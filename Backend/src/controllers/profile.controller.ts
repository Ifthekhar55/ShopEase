import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { ProfileService } from '../services/profile.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendResponse } from '../utils/ApiResponse';
import { getRouteParam } from '../utils/routeParam';
import { uploadToCloudinary } from '../utils/cloudinaryUpload';

export const getMe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await ProfileService.getMe(req.user!.id);
  sendResponse(res, 200, 'Profile fetched', user);
});

export const updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  let avatarUrl: string | undefined;
  if (req.file) {
    const uploaded = await uploadToCloudinary(req.file.buffer, 'shopease/avatars');
    avatarUrl = uploaded.url;
  }
  const user = await ProfileService.updateProfile(req.user!.id, {
    ...req.body,
    ...(avatarUrl && { avatar: avatarUrl }),
  });
  sendResponse(res, 200, 'Profile updated', user);
});

export const changePassword = asyncHandler(async (req: AuthRequest, res: Response) => {
  await ProfileService.changePassword(req.user!.id, req.body);
  sendResponse(res, 200, 'Password changed');
});

export const listAddresses = asyncHandler(async (req: AuthRequest, res: Response) => {
  const addresses = await ProfileService.listAddresses(req.user!.id);
  sendResponse(res, 200, 'Addresses fetched', addresses);
});

export const addAddress = asyncHandler(async (req: AuthRequest, res: Response) => {
  const address = await ProfileService.addAddress(req.user!.id, req.body);
  sendResponse(res, 201, 'Address added', address);
});

export const updateAddress = asyncHandler(async (req: AuthRequest, res: Response) => {
  const address = await ProfileService.updateAddress(
    req.user!.id,
    getRouteParam(req, 'id'),
    req.body
  );
  sendResponse(res, 200, 'Address updated', address);
});

export const deleteAddress = asyncHandler(async (req: AuthRequest, res: Response) => {
  await ProfileService.deleteAddress(req.user!.id, getRouteParam(req, 'id'));
  sendResponse(res, 200, 'Address deleted');
});