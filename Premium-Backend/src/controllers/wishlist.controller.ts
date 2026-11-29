import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { WishlistService } from '../services/wishlist.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendResponse } from '../utils/ApiResponse';
import { getRouteParam } from '../utils/routeParam';

export const getWishlist = asyncHandler(async (req: AuthRequest, res: Response) => {
  const wishlist = await WishlistService.getOrCreate(req.user!.id);
  sendResponse(res, 200, 'Wishlist fetched', wishlist);
});

export const addWishlistProduct = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await WishlistService.add(req.user!.id, getRouteParam(req, 'productId'));
  sendResponse(res, 200, 'Product added to wishlist', result);
});

export const removeWishlistProduct = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await WishlistService.remove(req.user!.id, getRouteParam(req, 'productId'));
  sendResponse(res, 200, 'Product removed from wishlist', result);
});
