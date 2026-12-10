import type { AuthResponse, LoginPayload, SignupPayload, User } from "@/types";
import { mockUser } from "./mock-data";

const useMocks = process.env.NEXT_PUBLIC_USE_MOCKS === "true";
const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";

function delay(ms: number = Math.random() * 800 + 200): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

// ── Client-side auth storage ──────────────────────────────────
const AUTH_KEY = "chat-docs-auth";

export function getStoredAuth(): { user: User; token: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function storeAuth(user: User, token: string): void {
  localStorage.setItem(AUTH_KEY, JSON.stringify({ user, token }));
}

export function clearAuth(): void {
  localStorage.removeItem(AUTH_KEY);
}

// ── API functions ─────────────────────────────────────────────
export async function login(payload: LoginPayload): Promise<AuthResponse> {
  if (useMocks) {
    await delay();
    if (payload.email === "error@test.com") {
      throw new Error("Invalid email or password");
    }
    const res = { user: mockUser, token: "mock-jwt-token" };
    storeAuth(res.user, res.token);
    return res;
  }
  const resp = await fetch(`${apiUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    const err = await resp.json();
    throw new Error(err.message || "Login failed");
  }
  const data: AuthResponse = await resp.json();
  storeAuth(data.user, data.token);
  return data;
}

export async function signup(payload: SignupPayload): Promise<AuthResponse> {
  if (useMocks) {
    await delay();
    if (payload.email === "exists@test.com") {
      throw new Error("An account with this email already exists");
    }
    const user: User = {
      ...mockUser,
      name: payload.name,
      email: payload.email,
    };
    const res = { user, token: "mock-jwt-token" };
    storeAuth(res.user, res.token);
    return res;
  }
  const resp = await fetch(`${apiUrl}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    const err = await resp.json();
    throw new Error(err.message || "Signup failed");
  }
  const data: AuthResponse = await resp.json();
  storeAuth(data.user, data.token);
  return data;
}

export async function forgotPassword(email: string): Promise<void> {
  if (useMocks) {
    await delay(1000);
    if (email === "error@test.com") {
      throw new Error("Failed to send reset email");
    }
    return;
  }
  const resp = await fetch(`${apiUrl}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (!resp.ok) {
    const err = await resp.json();
    throw new Error(err.message || "Failed to send reset email");
  }
}

export async function updateProfile(data: {
  name: string;
  email: string;
}): Promise<User> {
  if (useMocks) {
    await delay();
    const updated = { ...mockUser, ...data };
    storeAuth(updated, "mock-jwt-token");
    return updated;
  }
  const resp = await fetch(`${apiUrl}/api/auth/profile`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!resp.ok) {
    const err = await resp.json();
    throw new Error(err.message || "Failed to update profile");
  }
  return resp.json();
}

export async function deleteAccount(): Promise<void> {
  if (useMocks) {
    await delay();
    clearAuth();
    return;
  }
  const resp = await fetch(`${apiUrl}/api/auth/account`, {
    method: "DELETE",
  });
  if (!resp.ok) {
    throw new Error("Failed to delete account");
  }
  clearAuth();
}

export function logout(): void {
  clearAuth();
}
