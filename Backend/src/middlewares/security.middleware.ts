import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';

/** Minimal security headers (the useful subset of what helmet sets). */
export const securityHeaders = (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.removeHeader('X-Powered-By');
  next();
};

/**
 * Tiny in-memory fixed-window rate limiter. Good enough for a single instance
 * (e.g. one Render dyno); swap for a Redis-backed limiter if you scale out.
 */
export const rateLimit = (opts: { windowMs: number; max: number; message?: string }) => {
  const hits = new Map<string, { count: number; resetAt: number }>();

  // Drop expired entries so the map can't grow forever.
  setInterval(() => {
    const now = Date.now();
    for (const [key, v] of hits) if (v.resetAt <= now) hits.delete(key);
  }, opts.windowMs).unref();

  return (req: Request, _res: Response, next: NextFunction) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + opts.windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > opts.max) {
      return next(new ApiError(429, opts.message ?? 'Too many requests. Please try again shortly.'));
    }
    next();
  };
};
