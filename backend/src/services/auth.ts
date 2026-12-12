import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { Op } from "sequelize";
import { env } from "../config/env.js";
import { User, RefreshToken } from "../models/index.js";
import { BadRequestError, UnauthorizedError, ConflictError } from "../utils/errors.js";
import type { AuthPayload } from "../middleware/authenticate.js";

const ACCESS_TOKEN_EXPIRY = "1h";
const REFRESH_TOKEN_DAYS = 30;
const SALT_ROUNDS = 12;

function signAccessToken(user: User): string {
  const payload: AuthPayload = { userId: user.user_id, email: user.email };
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function createRefreshToken(userId: string, userAgent?: string): Promise<string> {
  const raw = crypto.randomBytes(48).toString("hex");
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);

  await RefreshToken.create({
    user_id: userId,
    token_hash: hashToken(raw),
    expires_at: expiresAt,
    user_agent: userAgent ?? null,
  });

  return raw;
}

interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: { userId: string; fullName: string; email: string };
}

export async function signup(fullName: string, email: string, password: string, userAgent?: string): Promise<AuthResult> {
  const existing = await User.findOne({ where: { email } });
  if (existing) throw new ConflictError("Email already registered");

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    full_name: fullName,
    email,
    password_hash: passwordHash,
  });

  const accessToken = signAccessToken(user);
  const refreshToken = await createRefreshToken(user.user_id, userAgent);

  return {
    accessToken,
    refreshToken,
    user: { userId: user.user_id, fullName: user.full_name, email: user.email },
  };
}

export async function login(email: string, password: string, userAgent?: string): Promise<AuthResult> {
  const user = await User.findOne({ where: { email } });
  if (!user) throw new UnauthorizedError("Invalid email or password");

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw new UnauthorizedError("Invalid email or password");

  const accessToken = signAccessToken(user);
  const refreshToken = await createRefreshToken(user.user_id, userAgent);

  return {
    accessToken,
    refreshToken,
    user: { userId: user.user_id, fullName: user.full_name, email: user.email },
  };
}

// Grace window: if a rotated token is reused within this window,
// return the replacement token's result instead of revoking everything.
// This prevents race conditions (e.g. concurrent refresh calls, page load
// + a stale tab both trying to refresh at the same time).
const ROTATION_GRACE_MS = 30_000; // 30 seconds

export async function refresh(rawToken: string, userAgent?: string): Promise<AuthResult> {
  const tokenHash = hashToken(rawToken);

  const existing = await RefreshToken.findOne({ where: { token_hash: tokenHash } });

  if (!existing) throw new UnauthorizedError("Invalid refresh token");

  // If this token was recently revoked (within grace window), serve
  // the replacement token instead of treating it as reuse.
  if (existing.revoked_at) {
    const age = Date.now() - existing.revoked_at.getTime();
    if (age < ROTATION_GRACE_MS && existing.replaced_by_token_id) {
      // Find the replacement and return a new access token for the same user
      const user = await User.findByPk(existing.user_id);
      if (!user) throw new UnauthorizedError("User not found");
      const accessToken = signAccessToken(user);
      // Return the same replacement refresh token (the cookie already has it
      // from the first successful refresh, so the client stays in sync).
      const replacement = await RefreshToken.findByPk(existing.replaced_by_token_id);
      if (replacement && !replacement.revoked_at) {
        // We can't return the raw token from the DB (it's hashed), but the
        // cookie already has the new one from the first request. Just return
        // a fresh access token — the refresh cookie is already correct.
        return {
          accessToken,
          refreshToken: rawToken, // client will re-set the same cookie
          user: { userId: user.user_id, fullName: user.full_name, email: user.email },
        };
      }
    }

    // Outside grace window — real reuse, revoke the whole chain
    console.warn(
      `[auth] Refresh token reuse detected for user ${existing.user_id}. ` +
      `Token was revoked ${existing.revoked_at.toISOString()}, ` +
      `age ${Math.round((Date.now() - existing.revoked_at.getTime()) / 1000)}s (grace ${ROTATION_GRACE_MS / 1000}s). ` +
      `UA: ${userAgent ?? "unknown"}`
    );
    await RefreshToken.update(
      { revoked_at: new Date() },
      { where: { user_id: existing.user_id, revoked_at: null } }
    );
    throw new UnauthorizedError("Refresh token reuse detected, all sessions revoked");
  }

  if (existing.expires_at < new Date()) {
    throw new UnauthorizedError("Refresh token expired");
  }

  // Rotate: revoke old, create new
  const user = await User.findByPk(existing.user_id);
  if (!user) throw new UnauthorizedError("User not found");

  const newRaw = crypto.randomBytes(48).toString("hex");
  const newExpires = new Date(Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);

  const newToken = await RefreshToken.create({
    user_id: user.user_id,
    token_hash: hashToken(newRaw),
    expires_at: newExpires,
    user_agent: userAgent ?? null,
  });

  existing.revoked_at = new Date();
  existing.replaced_by_token_id = newToken.refresh_token_id;
  await existing.save();

  const accessToken = signAccessToken(user);

  return {
    accessToken,
    refreshToken: newRaw,
    user: { userId: user.user_id, fullName: user.full_name, email: user.email },
  };
}

export async function resetPassword(email: string, newPassword: string): Promise<void> {
  const user = await User.findOne({ where: { email } });
  if (!user) throw new BadRequestError("No account with that email");

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  user.password_hash = passwordHash;
  await user.save();

  // Revoke all refresh tokens so existing sessions are invalidated
  await RefreshToken.update(
    { revoked_at: new Date() },
    { where: { user_id: user.user_id, revoked_at: null } }
  );
}

export async function logout(rawToken: string): Promise<void> {
  const tokenHash = hashToken(rawToken);
  await RefreshToken.update(
    { revoked_at: new Date() },
    { where: { token_hash: tokenHash, revoked_at: null } }
  );
}
