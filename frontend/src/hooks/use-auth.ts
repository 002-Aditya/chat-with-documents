"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import React from "react";
import type { User } from "@/types";
import { refresh, logout as apiLogout, setAccessToken } from "@/lib/api";

// One-time cleanup of legacy localStorage keys from earlier versions
const LEGACY_KEYS = ["auth_token", "chat-docs-auth", "user_id"];
function cleanupLegacyStorage() {
  try {
    for (const key of LEGACY_KEYS) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }
  } catch {
    // SSR or storage blocked — ignore
  }
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  isAuthenticated: false,
  setUser: () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cleanupLegacyStorage();

    refresh()
      .then((result) => {
        if (result?.user) {
          setUser(result.user);
        } else {
          // Refresh failed or no cookie — clear everything
          setAccessToken(null);
          setUser(null);
        }
      })
      .catch(() => {
        setAccessToken(null);
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const signOut = useCallback(async () => {
    try {
      await apiLogout();
    } catch {
      // Best effort — still clear client state
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  return React.createElement(
    AuthContext.Provider,
    {
      value: {
        user,
        loading,
        isAuthenticated: !!user,
        setUser,
        signOut,
      },
    },
    children
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
