import type { AdminUser } from "./types";

const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:5000/api").replace(/\/+$/, "");

/** Kept in memory only. The HTTP-only admin refresh cookie restores it after a reload. */
let accessToken: string | null = null;
export const setAccessToken = (t: string | null) => {
  accessToken = t;
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const errorMessage = (err: unknown, fallback = "Something went wrong. Please try again.") =>
  err instanceof Error && err.message ? err.message : fallback;

let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredHandler = (fn: (() => void) | null) => {
  onSessionExpired = fn;
};

async function parse(res: Response): Promise<{ message?: string; data?: unknown }> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

async function request(endpoint: string, options: RequestInit, token: string | null) {
  const headers = new Headers(options.headers || {});
  headers.set("X-Client", "admin"); // gives the admin its own session cookie on the API
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body !== undefined && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  try {
    return await fetch(`${API_URL}${endpoint}`, { ...options, headers, credentials: "include" });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
}

export interface Session {
  user: AdminUser;
  accessToken: string;
}

let refreshInFlight: Promise<Session | null> | null = null;

export function refreshSession(): Promise<Session | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await request("/auth/refresh", { method: "POST" }, null);
        if (!res.ok) return null;
        const data = (await parse(res)).data as Session | undefined;
        if (!data?.accessToken || data.user?.role !== "ADMIN") return null;
        accessToken = data.accessToken;
        return data;
      } catch {
        return null;
      } finally {
        setTimeout(() => (refreshInFlight = null), 0);
      }
    })();
  }
  return refreshInFlight;
}

export async function apiFetch<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<T> {
  let res = await request(endpoint, options, accessToken);

  // Access tokens are short-lived: refresh once on a 401 and retry the original request.
  if (res.status === 401 && !endpoint.startsWith("/auth/")) {
    const session = await refreshSession();
    if (session) {
      res = await request(endpoint, options, session.accessToken);
    } else if (accessToken) {
      accessToken = null;
      onSessionExpired?.();
    }
  }

  const body = await parse(res);
  if (!res.ok) {
    throw new ApiError(body.message || (res.status >= 500 ? "The server ran into a problem. Please try again." : "Something went wrong."), res.status);
  }
  return body.data as T;
}

/** Builds a query string, skipping empty values. */
export const qs = (params: Record<string, string | number | undefined | null>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : "";
};
