/**
 * Auth refresh resilience tests:
 * 4. Two concurrent legitimate refreshes both succeed (grace window)
 * 5. A replayed, already-rotated token still revokes all sessions
 * 6. Refresh rate limit is generous enough for normal navigation
 *
 * Tests 4 and 5 use the auth service directly with mocked models.
 * Test 6 uses supertest against a mini Express app with the rate limiter.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import cookieParser from "cookie-parser";
import request from "supertest";

// ── Test 6: Rate limit for refresh is generous ──────────────

describe("refresh rate limit", () => {
  it("allows 30+ rapid refresh requests without 429", async () => {
    // Build a minimal app with the real rate limiter
    const { refreshRateLimit } = await import("../middleware/rate-limit.js");

    const app = express();
    app.use(cookieParser());
    app.post(
      "/api/auth/refresh",
      refreshRateLimit,
      (_req, res) => {
        res.json({ accessToken: "tok", user: { userId: "u1", fullName: "T", email: "t@t.com" } });
      }
    );

    // Fire 40 requests sequentially (simulates navigating between pages)
    const statuses: number[] = [];
    for (let i = 0; i < 40; i++) {
      const res = await request(app).post("/api/auth/refresh");
      statuses.push(res.status);
    }

    // All 40 should be 200 — the refresh limiter allows 120/15min
    expect(statuses.every((s) => s === 200)).toBe(true);
  });

  it("returns 429 with Retry-After when refresh limit is exceeded", async () => {
    // Create a limiter with a tiny max for testing
    const rateLimit = (await import("express-rate-limit")).default;
    const tightLimiter = rateLimit({
      windowMs: 60_000,
      max: 2,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      handler: (_req, res) => {
        res.set("Retry-After", "60");
        res.status(429).json({ error: { message: "Too many", code: "RATE_LIMITED" } });
      },
    });

    const app = express();
    app.post("/api/auth/refresh", tightLimiter, (_req, res) => {
      res.json({ ok: true });
    });

    await request(app).post("/api/auth/refresh").expect(200);
    await request(app).post("/api/auth/refresh").expect(200);
    const res = await request(app).post("/api/auth/refresh");

    expect(res.status).toBe(429);
    expect(res.headers["retry-after"]).toBe("60");
    expect(res.body.error.code).toBe("RATE_LIMITED");
  });
});

// ── Tests 4 & 5: Concurrent refresh + replay detection ─────

// We test the auth service by mocking the Sequelize models.

describe("auth service refresh", () => {
  // Dynamically import so we can mock
  let authService: typeof import("../services/auth.js");

  const fakeUser = {
    user_id: "user-1",
    full_name: "Test",
    email: "test@test.com",
    password_hash: "hash",
  };

  beforeEach(async () => {
    vi.resetModules();
  });

  it("two concurrent refreshes both succeed via grace window", async () => {
    // We simulate the scenario:
    // 1. Both requests arrive with the same token_hash
    // 2. First one rotates the token (revokes old, creates new)
    // 3. Second finds revoked_at set but within grace window → returns new access token

    // Mock crypto and jwt
    vi.doMock("node:crypto", () => {
      let callCount = 0;
      return {
        default: {
          createHash: () => ({
            update: (input: string) => ({
              digest: () => `hash_${input}`,
            }),
          }),
          randomBytes: () => ({
            toString: () => `random_token_${callCount++}`,
          }),
        },
      };
    });

    vi.doMock("jsonwebtoken", () => ({
      default: {
        sign: () => "jwt-access-token",
      },
    }));

    vi.doMock("../config/env.js", () => ({
      env: { JWT_SECRET: "test-secret" },
    }));

    // Track state of the "existing" token to simulate concurrent access
    let existingRevoked = false;
    let replacementId: string | null = null;

    const existingToken = {
      user_id: "user-1",
      revoked_at: null as Date | null,
      replaced_by_token_id: null as string | null,
      expires_at: new Date(Date.now() + 86400000),
      save: vi.fn(async function(this: typeof existingToken) {
        existingRevoked = true;
        return this;
      }),
    };

    const replacementToken = {
      refresh_token_id: "replacement-id",
      revoked_at: null,
    };

    vi.doMock("../models/index.js", () => ({
      User: {
        findByPk: vi.fn(async () => fakeUser),
      },
      RefreshToken: {
        findOne: vi.fn(async () => {
          // If it's been revoked by the first call, return the revoked version
          if (existingRevoked) {
            return {
              ...existingToken,
              revoked_at: new Date(), // just now
              replaced_by_token_id: "replacement-id",
            };
          }
          return { ...existingToken };
        }),
        create: vi.fn(async () => {
          replacementId = "replacement-id";
          return replacementToken;
        }),
        findByPk: vi.fn(async (id: string) => {
          if (id === "replacement-id") return replacementToken;
          return null;
        }),
        update: vi.fn(),
      },
    }));

    authService = await import("../services/auth.js");

    // First refresh — should succeed normally
    const result1 = await authService.refresh("token-A");
    expect(result1.accessToken).toBe("jwt-access-token");

    // Second refresh with same token — should hit grace window and succeed
    const result2 = await authService.refresh("token-A");
    expect(result2.accessToken).toBe("jwt-access-token");
  });

  it("replayed token outside grace window revokes all sessions", async () => {
    vi.doMock("node:crypto", () => ({
      default: {
        createHash: () => ({
          update: () => ({
            digest: () => "hash_replayed",
          }),
        }),
        randomBytes: () => ({
          toString: () => "random_new_token",
        }),
      },
    }));

    vi.doMock("jsonwebtoken", () => ({
      default: {
        sign: () => "jwt-access-token",
      },
    }));

    vi.doMock("../config/env.js", () => ({
      env: { JWT_SECRET: "test-secret" },
    }));

    const updateMock = vi.fn();

    vi.doMock("../models/index.js", () => ({
      User: {
        findByPk: vi.fn(async () => fakeUser),
      },
      RefreshToken: {
        findOne: vi.fn(async () => ({
          user_id: "user-1",
          // Revoked 60 seconds ago — well outside the 30s grace window
          revoked_at: new Date(Date.now() - 60_000),
          replaced_by_token_id: "old-replacement",
          expires_at: new Date(Date.now() + 86400000),
        })),
        create: vi.fn(),
        findByPk: vi.fn(async () => null),
        update: updateMock,
      },
    }));

    authService = await import("../services/auth.js");

    await expect(authService.refresh("replayed-token")).rejects.toThrow(
      "Refresh token reuse detected, all sessions revoked"
    );

    // Verify all sessions for the user were revoked
    expect(updateMock).toHaveBeenCalledWith(
      { revoked_at: expect.any(Date) },
      { where: { user_id: "user-1", revoked_at: null } }
    );
  });
});
