"use client";

import { useState, useCallback, useEffect } from "react";
import type { User } from "@/types";
import { getStoredAuth, clearAuth } from "@/lib/api/auth";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = getStoredAuth();
    setUser(stored?.user ?? null);
    setLoading(false);
  }, []);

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
