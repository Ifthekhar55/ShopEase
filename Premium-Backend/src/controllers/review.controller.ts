import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { ReviewService } from '../services/review.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendResponse } from '../utils/ApiResponse';
import { getRouteParam } from '../utils/routeParam';

export const createReview = asyncHandler(async (req: AuthRequest, res: Response) => {
  const review = await ReviewService.create(
    req.user!.id,
    getRouteParam(req, 'productId'),
    req.body
  );
  sendResponse(res, 201, 'Review created', review);
});

export const listReviews = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const result = await ReviewService.listForProduct(getRouteParam(req, 'productId'), page, limit);
  sendResponse(res, 200, 'Reviews fetched', result);
});

export const deleteReview = asyncHandler(async (req: AuthRequest, res: Response) => {
  await ReviewService.delete(req.user!.id, getRouteParam(req, 'id'));
  sendResponse(res, 200, 'Review deleted');
});