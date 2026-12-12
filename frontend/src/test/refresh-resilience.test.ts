/**
 * Tests for refresh token resilience:
 * 1. 429 → backoff + retry → stays signed in
 * 2. 401 → logout
 * 3. Single-flight dedup: 10 concurrent calls → exactly 1 POST
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// We test the api module directly. The module uses global fetch,
// so we mock that.
let api: typeof import("@/lib/api");

beforeEach(async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.stubGlobal("fetch", vi.fn());
  // Fresh module state for each test (clears accessToken, refreshPromise)
  vi.resetModules();
  api = await import("@/lib/api");
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function mockResponse(status: number, body: object = {}, headers: Record<string, string> = {}): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(headers),
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
  } as unknown as Response;
}

const fakeAuthBody = {
  accessToken: "new-access-token",
  user: { userId: "u1", fullName: "Test User", email: "test@test.com" },
};

describe("refresh resilience", () => {
  it("retries on 429 with Retry-After and stays signed in", async () => {
    const fetchMock = vi.mocked(fetch);

    // First call: 429 with Retry-After: 2
    fetchMock.mockResolvedValueOnce(
      mockResponse(429, { error: { message: "Too many", code: "RATE_LIMITED" } }, { "Retry-After": "2" })
    );
    // Second call after backoff: 200
    fetchMock.mockResolvedValueOnce(mockResponse(200, fakeAuthBody));

    const resultPromise = api.refresh();

    // Advance time past the 2s Retry-After
    await vi.advanceTimersByTimeAsync(2500);

    const result = await resultPromise;

    expect(result).not.toBeNull();
    expect(result?.accessToken).toBe("new-access-token");
    expect(result?.user.email).toBe("test@test.com");
    expect(api.getAccessToken()).toBe("new-access-token");

    // Exactly 2 fetch calls: first 429, second 200
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("clears session on 401 from refresh", async () => {
    const fetchMock = vi.mocked(fetch);

    // Set an initial token so we can verify it gets cleared
    api.setAccessToken("old-token");

    fetchMock.mockResolvedValueOnce(
      mockResponse(401, { error: { message: "Invalid refresh token", code: "UNAUTHORIZED" } })
    );

    const result = await api.refresh();

    expect(result).toBeNull();
    expect(api.getAccessToken()).toBeNull();
    // Only 1 call — no retry on 401
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("deduplicates concurrent refresh calls into a single fetch", async () => {
    const fetchMock = vi.mocked(fetch);

    // Single 200 response
    fetchMock.mockResolvedValueOnce(mockResponse(200, fakeAuthBody));

    // Fire 10 concurrent refreshes
    const promises = Array.from({ length: 10 }, () => api.refresh());
    const results = await Promise.all(promises);

    // All 10 get the same result
    for (const result of results) {
      expect(result).not.toBeNull();
      expect(result?.accessToken).toBe("new-access-token");
    }

    // Only 1 actual fetch call
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("gives up after MAX_REFRESH_RETRIES 429s", async () => {
    const fetchMock = vi.mocked(fetch);

    // Return 429 four times (initial + 3 retries)
    for (let i = 0; i < 4; i++) {
      fetchMock.mockResolvedValueOnce(
        mockResponse(429, { error: { message: "Too many", code: "RATE_LIMITED" } }, { "Retry-After": "1" })
      );
    }

    const resultPromise = api.refresh();

    // Advance enough time for all retries
    await vi.advanceTimersByTimeAsync(15000);

    const result = await resultPromise;

    // After exhausting retries on 429, session is cleared
    expect(result).toBeNull();
    expect(api.getAccessToken()).toBeNull();
    // initial + 3 retries = 4 calls
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("uses exponential backoff when no Retry-After header", async () => {
    const fetchMock = vi.mocked(fetch);

    // 429 without Retry-After, then 200
    fetchMock.mockResolvedValueOnce(
      mockResponse(429, { error: { message: "Too many", code: "RATE_LIMITED" } })
    );
    fetchMock.mockResolvedValueOnce(mockResponse(200, fakeAuthBody));

    const resultPromise = api.refresh();

    // Default backoff for attempt 0: 1000ms * 2^0 = 1000ms
    await vi.advanceTimersByTimeAsync(1500);

    const result = await resultPromise;
    expect(result).not.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
