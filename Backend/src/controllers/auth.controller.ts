import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { AuthService } from '../services/auth.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendResponse } from '../utils/ApiResponse';
import { env } from '../config/env';

const isProd = env.NODE_ENV === 'production';

// In production the frontend (Vercel) and API (Render) are different sites, so the
// refresh cookie must be SameSite=None; Secure or the browser will never send it.
// Locally (localhost:5173 -> localhost:5000) Lax works fine.
const REFRESH_COOKIE_BASE = {
  httpOnly: true,
  secure: isProd,
  sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
  path: '/',
};

const REFRESH_COOKIE_OPTIONS = {
  ...REFRESH_COOKIE_BASE,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

export const register = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { user, accessToken, refreshToken } = await AuthService.register(req.body);

  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);

  sendResponse(res, 201, 'User registered successfully', { user, accessToken });
});

export const login = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { user, accessToken, refreshToken } = await AuthService.login(req.body);

  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);

  sendResponse(res, 200, 'Login successful', { user, accessToken });
});

export const refresh = asyncHandler(async (req: AuthRequest, res: Response) => {
  const refreshToken = req.cookies?.refreshToken;
  const { user, accessToken, refreshToken: newRefreshToken } = await AuthService.refresh(refreshToken);

  res.cookie('refreshToken', newRefreshToken, REFRESH_COOKIE_OPTIONS);

  sendResponse(res, 200, 'Token refreshed', { user, accessToken });
});

export const logout = asyncHandler(async (_req: AuthRequest, res: Response) => {
  res.clearCookie('refreshToken', REFRESH_COOKIE_BASE);
  sendResponse(res, 200, 'Logged out successfully');
});

export const getMe = asyncHandler(async (req: AuthRequest, res: Response) => {
  sendResponse(res, 200, 'User fetched', { user: req.user });
});
