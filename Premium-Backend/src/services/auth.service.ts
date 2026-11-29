import bcrypt from 'bcryptjs';
import prisma from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { RegisterInput, LoginInput } from '../validators/auth.validator';
import { EmailService } from './email.service';

const publicUser = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  avatar: true,
} as const;

export class AuthService {
  static async register(input: RegisterInput) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new ApiError(409, 'An account with this email already exists');

    const hashedPassword = await bcrypt.hash(input.password, 10);

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: hashedPassword,
        phone: input.phone || null,
      },
      select: publicUser,
    });

    // Send welcome email (fire-and-forget)
    EmailService.sendWelcomeEmail(user.email, user.name).catch(() => {});

    const payload = { userId: user.id, role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    return { user, accessToken, refreshToken };
  }

  static async login(input: LoginInput, opts: { requireAdmin?: boolean } = {}) {
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user) throw new ApiError(401, 'Invalid email or password');
    if (!user.isActive) throw new ApiError(403, 'This account has been deactivated');

    const isMatch = await bcrypt.compare(input.password, user.passwordHash);
    if (!isMatch) throw new ApiError(401, 'Invalid email or password');
    // Checked after the password so we don't reveal which emails belong to admins.
    if (opts.requireAdmin && user.role !== 'ADMIN') throw new ApiError(403, 'This account does not have admin access');

    const payload = { userId: user.id, role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
      },
      accessToken,
      refreshToken,
    };
  }

  /** Exchange a valid refresh cookie for a new access token and the current user. */
  static async refresh(refreshToken: string, opts: { requireAdmin?: boolean } = {}) {
    if (!refreshToken) throw new ApiError(401, 'Refresh token required');

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw new ApiError(401, 'Invalid refresh token');
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { ...publicUser, isActive: true },
    });
    if (!user || !user.isActive) throw new ApiError(401, 'User not found');
    if (opts.requireAdmin && user.role !== 'ADMIN') throw new ApiError(403, 'This account does not have admin access');

    const { isActive: _isActive, ...safeUser } = user;
    const payload = { userId: user.id, role: user.role };

    return {
      user: safeUser,
      accessToken: signAccessToken(payload),
      refreshToken: signRefreshToken(payload),
    };
  }
}
