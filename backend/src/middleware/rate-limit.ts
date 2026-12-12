import rateLimit from "express-rate-limit";
import type { Request } from "express";

// ── Login / Signup limiter ──────────────────────────────────
// Strict: 30 requests per 15 min, keyed by IP+email for login.
export const AUTH_WINDOW_MS = 15 * 60 * 1000; // 15 min
export const AUTH_MAX_REQUESTS = 30;

export const authRateLimit = rateLimit({
  windowMs: AUTH_WINDOW_MS,
  max: AUTH_MAX_REQUESTS,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    const ip = req.ip ?? "unknown";
    if (req.body?.email) {
      return `${ip}:${req.body.email}`;
    }
    return ip;
  },
  handler: (_req, res) => {
    const retryAfterSec = Math.ceil(AUTH_WINDOW_MS / 1000);
    res.set("Retry-After", String(retryAfterSec));
    res.status(429).json({
      error: {
        message: "Too many requests, please try again later",
        code: "RATE_LIMITED",
        retryAfterSeconds: retryAfterSec,
      },
    });
  },
});

// ── Refresh limiter ─────────────────────────────────────────
// Generous: 120 requests per 15 min per IP. Refresh fires on every
// page load, so normal navigation must never trip this.
export const REFRESH_WINDOW_MS = 15 * 60 * 1000;
export const REFRESH_MAX_REQUESTS = 120;

export const refreshRateLimit = rateLimit({
  windowMs: REFRESH_WINDOW_MS,
  max: REFRESH_MAX_REQUESTS,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, res) => {
    const retryAfterSec = Math.ceil(REFRESH_WINDOW_MS / 1000);
    res.set("Retry-After", String(retryAfterSec));
    res.status(429).json({
      error: {
        message: "Too many requests, please try again later",
        code: "RATE_LIMITED",
        retryAfterSeconds: retryAfterSec,
      },
    });
  },
});
