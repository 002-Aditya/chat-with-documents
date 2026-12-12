import rateLimit from "express-rate-limit";
import type { Request } from "express";

// Window: 15 minutes, max 30 requests per IP+email combo for login,
// 30 per IP for other auth endpoints (signup, refresh, logout).
export const AUTH_WINDOW_MS = 15 * 60 * 1000; // 15 min
export const AUTH_MAX_REQUESTS = 30;

export const authRateLimit = rateLimit({
  windowMs: AUTH_WINDOW_MS,
  max: AUTH_MAX_REQUESTS,
  standardHeaders: "draft-7", // RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    // For login, scope the limiter to IP + email to prevent one user
    // from locking out another on the same IP while still limiting brute-force.
    const ip = req.ip ?? "unknown";
    if (req.params.action === "login" && req.body?.email) {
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
