import crypto from "node:crypto";
import { env } from "../config/env.js";

const OTP_EXPIRY_SECONDS = 60;
const OTP_DIGITS = 6;

/**
 * Derive a time-based OTP from the user's email and a server secret.
 * No database storage needed — the same inputs produce the same code
 * within the same time window.
 */
function deriveOtp(email: string, timeWindow: number): string {
  const data = `${email.toLowerCase()}:${timeWindow}`;
  const hmac = crypto
    .createHmac("sha256", env.JWT_SECRET)
    .update(data)
    .digest("hex");
  // Take first 8 hex chars → parse as int → modulo 10^digits
  const num = parseInt(hmac.slice(0, 8), 16) % 10 ** OTP_DIGITS;
  return num.toString().padStart(OTP_DIGITS, "0");
}

function currentWindow(): number {
  return Math.floor(Date.now() / (OTP_EXPIRY_SECONDS * 1000));
}

/** Generate an OTP for the given email (valid for OTP_EXPIRY_SECONDS). */
export function generateOtp(email: string): { otp: string; expirySeconds: number } {
  const otp = deriveOtp(email, currentWindow());
  return { otp, expirySeconds: OTP_EXPIRY_SECONDS };
}

/**
 * Verify an OTP. Checks both the current window and the previous one
 * to handle codes generated near the boundary.
 */
export function verifyOtp(email: string, otp: string): boolean {
  const window = currentWindow();
  return (
    otp === deriveOtp(email, window) ||
    otp === deriveOtp(email, window - 1)
  );
}
