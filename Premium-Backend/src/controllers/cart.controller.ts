import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { CartService } from '../services/cart.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendResponse } from '../utils/ApiResponse';
import { getRouteParam } from '../utils/routeParam';

export const getCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  const cart = await CartService.getOrCreateCart(req.user!.id);
  sendResponse(res, 200, 'Cart fetched', cart);
});

export const addToCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  const cart = await CartService.addItem(req.user!.id, req.body);
  sendResponse(res, 200, 'Item added to cart', cart);
});

export const updateCartItem = asyncHandler(async (req: AuthRequest, res: Response) => {
  const cart = await CartService.updateItem(
    req.user!.id,
    getRouteParam(req, 'itemId'),
    req.body.quantity
  );
  sendResponse(res, 200, 'Cart updated', cart);
});

export const removeCartItem = asyncHandler(async (req: AuthRequest, res: Response) => {
  const cart = await CartService.removeItem(req.user!.id, getRouteParam(req, 'itemId'));
  sendResponse(res, 200, 'Item removed', cart);
});

export const clearCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  const cart = await CartService.clearCart(req.user!.id);
  sendResponse(res, 200, 'Cart cleared', cart);
});