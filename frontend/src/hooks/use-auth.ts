"use client";

import { useState, useCallback } from "react";
import type { User } from "@/types";
import { getStoredAuth, clearAuth } from "@/lib/api/auth";

function getInitialUser(): User | null {
  if (typeof window === "undefined") return null;
  return getStoredAuth()?.user ?? null;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(getInitialUser);
  const [loading] = useState(false);

  const refreshUser = useCallback(() => {
    const stored = getStoredAuth();
    setUser(stored?.user ?? null);
  }, []);

  const signOut = useCallback(() => {
    clearAuth();
    setUser(null);
  }, []);

  return { user, loading, isAuthenticated: !!user, refreshUser, signOut };
}
