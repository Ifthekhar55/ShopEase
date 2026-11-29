import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { AdminService } from '../services/admin.service';
import { CategoryService } from '../services/category.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendResponse } from '../utils/ApiResponse';
import { ApiError } from '../utils/ApiError';
import { getRouteParam } from '../utils/routeParam';
import {
  adminOrderQuerySchema,
  adminProductQuerySchema,
  adminUserQuerySchema,
} from '../validators/admin.validator';

/** Parses a query string with a zod schema, turning failures into a readable 400. */
function parseQuery<T>(schema: { safeParse: (v: unknown) => { success: true; data: T } | { success: false; error: { issues: { path: (string | number)[]; message: string }[] } } }, query: unknown): T {
  const parsed = schema.safeParse(query);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', '));
  }
  return parsed.data;
}

export const getStats = asyncHandler(async (_req: AuthRequest, res: Response) => {
  sendResponse(res, 200, 'Stats fetched', await AdminService.stats());
});

export const listOrders = asyncHandler(async (req: AuthRequest, res: Response) => {
  sendResponse(res, 200, 'Orders fetched', await AdminService.listOrders(parseQuery(adminOrderQuerySchema, req.query)));
});

export const getOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  sendResponse(res, 200, 'Order fetched', await AdminService.getOrder(getRouteParam(req, 'id')));
});

export const updateOrderStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await AdminService.updateOrderStatus(getRouteParam(req, 'id'), req.body.status);
  sendResponse(res, 200, 'Order updated', order);
});

export const listProducts = asyncHandler(async (req: AuthRequest, res: Response) => {
  sendResponse(res, 200, 'Products fetched', await AdminService.listProducts(parseQuery(adminProductQuerySchema, req.query)));
});

export const listCategories = asyncHandler(async (_req: AuthRequest, res: Response) => {
  sendResponse(res, 200, 'Categories fetched', await CategoryService.findAllForAdmin());
});

export const listUsers = asyncHandler(async (req: AuthRequest, res: Response) => {
  sendResponse(res, 200, 'Users fetched', await AdminService.listUsers(parseQuery(adminUserQuerySchema, req.query)));
});

export const updateUser = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await AdminService.setUserActive(req.user!.id, getRouteParam(req, 'id'), req.body.isActive);
  sendResponse(res, 200, user.isActive ? 'Account reactivated' : 'Account deactivated', user);
});
