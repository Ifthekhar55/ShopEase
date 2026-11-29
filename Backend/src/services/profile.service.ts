import bcrypt from 'bcryptjs';
import prisma from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import {
  AddressInput,
  ChangePasswordInput,
  UpdateProfileInput,
} from '../validators/profile.validator';

export class ProfileService {
  static async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        role: true,
        createdAt: true,
        addresses: true,
      },
    });
    if (!user) throw new ApiError(404, 'User not found');
    return user;
  }

  static async updateProfile(userId: string, input: UpdateProfileInput) {
    return prisma.user.update({
      where: { id: userId },
      data: input,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
      },
    });
  }

  static async changePassword(userId: string, input: ChangePasswordInput) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new ApiError(404, 'User not found');

    const isMatch = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!isMatch) throw new ApiError(401, 'Current password is incorrect');

    const hashed = await bcrypt.hash(input.newPassword, 10);
    await prisma.user.update({ where: { id: userId }, data: { passwordHash: hashed } });
  }

  // ---- Addresses ----
  static async listAddresses(userId: string) {
    return prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { id: 'asc' }],
    });
  }

  static async addAddress(userId: string, input: AddressInput) {
    if (input.isDefault) {
      await prisma.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }
    return prisma.address.create({ data: { ...input, userId } });
  }

  static async updateAddress(userId: string, addressId: string, input: Partial<AddressInput>) {
    const addr = await prisma.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!addr) throw new ApiError(404, 'Address not found');

    if (input.isDefault) {
      await prisma.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }
    return prisma.address.update({ where: { id: addressId }, data: input });
  }

  static async deleteAddress(userId: string, addressId: string) {
    const addr = await prisma.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!addr) throw new ApiError(404, 'Address not found');
    await prisma.address.delete({ where: { id: addressId } });
  }
}