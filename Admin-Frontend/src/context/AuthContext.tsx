import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { apiFetch, refreshSession, setAccessToken, setSessionExpiredHandler, type Session } from "../lib/api";
import type { AdminUser } from "../lib/types";

interface AuthContextType {
  user: AdminUser | null;
  /** True until we've tried to restore a session from the refresh cookie. */
  loading: boolean;
  /** Throws an Error with a readable message on failure. */
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Set when a signed-in session was ended by the server (token expired / account disabled). */
  expired: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    let alive = true;
    refreshSession()
      .then((s) => alive && setUser(s?.user ?? null))
      .finally(() => alive && setLoading(false));
    setSessionExpiredHandler(() => {
      setUser(null);
      setExpired(true);
    });
    return () => {
      alive = false;
      setSessionExpiredHandler(null);
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiFetch<Session>("/auth/login", { method: "POST", body: JSON.stringify({ email: email.trim(), password }) });
    if (data.user.role !== "ADMIN") throw new Error("This account does not have admin access");
    setAccessToken(data.accessToken);
    setExpired(false);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      /* always clear the local session */
    } finally {
      setAccessToken(null);
      setUser(null);
      setExpired(false);
    }
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout, expired }), [user, loading, login, logout, expired]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
