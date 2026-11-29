const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) || "http://localhost:5000/api").replace(/\/+$/, "");

/** The access token lives in memory only; the refresh cookie restores it after a reload. */
let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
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

async function parse(response: Response): Promise<{ message?: string; data?: unknown }> {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {}; // e.g. an HTML error page from a proxy while the server wakes up
  }
}

async function request(endpoint: string, options: RequestInit, token: string | null) {
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!(options.body instanceof FormData) && options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  try {
    return await fetch(`${API_URL}${endpoint}`, { ...options, headers, credentials: "include" });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
}

export interface SessionData {
  user: import("../types").User;
  accessToken: string;
}

let refreshInFlight: Promise<SessionData | null> | null = null;

/** Exchanges the HTTP-only refresh cookie for a fresh access token. Concurrent calls share one request. */
export function refreshSession(): Promise<SessionData | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await request("/auth/refresh", { method: "POST" }, null);
        if (!res.ok) return null;
        const body = await parse(res);
        const data = body.data as SessionData | undefined;
        if (!data?.accessToken) return null;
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
  let response = await request(endpoint, options, accessToken);

  // Access tokens are short-lived: on a 401 refresh once and retry the original request.
  if (response.status === 401 && !endpoint.startsWith("/auth/")) {
    const session = await refreshSession();
    if (session) {
      response = await request(endpoint, options, session.accessToken);
    } else if (accessToken) {
      accessToken = null;
      onSessionExpired?.();
    }
  }

  const body = await parse(response);

  if (!response.ok) {
    const fallback =
      response.status >= 500 ? "The server ran into a problem. Please try again in a moment." : "Something went wrong.";
    throw new ApiError(body.message || fallback, response.status);
  }

  return body.data as T;
}
