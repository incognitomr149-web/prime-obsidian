"use client";

import { useEffect, useState, useCallback } from "react";

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  emailVerified: boolean;
  avatarUrl: string | null;
};

type AuthState = {
  user: SessionUser | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

/**
 * Client-side hook for reading the current session via `/api/auth/me`.
 * Use this in client components that need the logged-in user (e.g. account
 * pages rendered without a server-side `getCurrentUser()` call).
 */
export function useAuth(): AuthState {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (res.status === 401) {
        setUser(null);
        return;
      }
      if (!res.ok) throw new Error("Failed to load session");
      const json = (await res.json()) as { success: boolean; data?: { user: SessionUser } };
      setUser(json.data?.user ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { user, loading, error, refresh };
}
