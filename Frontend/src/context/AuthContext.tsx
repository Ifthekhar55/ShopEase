import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { apiFetch, refreshSession, setAccessToken, setSessionExpiredHandler } from "../lib/api";
import type { User } from "../types";

interface AuthContextType {
  user: User | null;
  /** True until we've tried to restore a session from the refresh cookie. */
  loading: boolean;
  login: (data: { user: User; accessToken: string }) => void;
  logout: () => Promise<void>;
  updateUser: (patch: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    // Restore the session from the HTTP-only refresh cookie (also returns the user).
    refreshSession()
      .then((session) => alive && setUser(session?.user ?? null))
      .finally(() => alive && setLoading(false));
    setSessionExpiredHandler(() => setUser(null));
    return () => {
      alive = false;
      setSessionExpiredHandler(null);
    };
  }, []);

  const login = useCallback((data: { user: User; accessToken: string }) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      /* clear the local session regardless */
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const updateUser = useCallback((patch: Partial<User>) => setUser((u) => (u ? { ...u, ...patch } : u)), []);

  const value = useMemo(() => ({ user, loading, login, logout, updateUser }), [user, loading, login, logout, updateUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
