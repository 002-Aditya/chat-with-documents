import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import { authRateLimit, refreshRateLimit } from "../middleware/rate-limit.js";
import * as authService from "../services/auth.js";
import { generateOtp, verifyOtp } from "../services/otp.js";
import { sendOtpEmail } from "../services/mail.js";
import { BadRequestError } from "../utils/errors.js";
import { strongPasswordSchema } from "../utils/password.js";

const router = Router();

const signupSchema = z.object({
  fullName: z.string().min(2).max(255),
  email: z.string().email(),
  password: strongPasswordSchema,
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const sendOtpSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
  newPassword: strongPasswordSchema,
});

const REFRESH_COOKIE = "refresh_token";
const REFRESH_MAX_AGE = 30 * 24 * 60 * 60 * 1000;

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: REFRESH_MAX_AGE,
    path: "/",
  });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
  });
}

// Apply the strict login limiter only to login/signup; refresh gets its own generous limiter.
function perActionRateLimit(req: Request, res: Response, next: NextFunction) {
  const action = req.params.action;
  if (action === "refresh") {
    return refreshRateLimit(req, res, next);
  }
  if (action === "login" || action === "signup" || action === "send-otp" || action === "reset-password") {
    return authRateLimit(req, res, next);
  }
  // logout and unknown actions — no rate limit needed
  next();
}

router.post("/:action", perActionRateLimit, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userAgent = req.headers["user-agent"];

    switch (req.params.action) {
      case "signup": {
        const body = signupSchema.parse(req.body);
        const result = await authService.signup(body.fullName, body.email, body.password, userAgent);
        setRefreshCookie(res, result.refreshToken);
        res.status(201).json({ accessToken: result.accessToken, user: result.user });
        return;
      }
      case "login": {
        const body = loginSchema.parse(req.body);
        const result = await authService.login(body.email, body.password, userAgent);
        setRefreshCookie(res, result.refreshToken);
        res.json({ accessToken: result.accessToken, user: result.user });
        return;
      }
      case "refresh": {
        const rawToken = req.cookies[REFRESH_COOKIE];
        if (!rawToken) {
          next(new BadRequestError("No refresh token"));
          return;
        }
        const result = await authService.refresh(rawToken, userAgent);
        setRefreshCookie(res, result.refreshToken);
        res.json({ accessToken: result.accessToken, user: result.user });
        return;
      }
      case "logout": {
        const rawToken = req.cookies[REFRESH_COOKIE];
        if (rawToken) await authService.logout(rawToken);
        clearRefreshCookie(res);
        res.json({ message: "Logged out" });
        return;
      }
      case "send-otp": {
        const body = sendOtpSchema.parse(req.body);
        const { otp, expirySeconds } = generateOtp(body.email);
        await sendOtpEmail(body.email, otp, expirySeconds);
        res.json({ message: "OTP sent", expirySeconds });
        return;
      }
      case "reset-password": {
        const body = resetPasswordSchema.parse(req.body);
        if (!verifyOtp(body.email, body.otp)) {
          throw new BadRequestError("Invalid or expired verification code");
        }
        await authService.resetPassword(body.email, body.newPassword);
        clearRefreshCookie(res);
        res.json({ message: "Password reset successfully" });
        return;
      }
      default:
        next(new BadRequestError(`Unknown action: ${req.params.action}`));
    }
  } catch (err) {
    next(err);
  }
});

export default router;
