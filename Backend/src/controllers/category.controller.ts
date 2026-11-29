import { Request, Response } from 'express';
import { CategoryService } from '../services/category.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendResponse } from '../utils/ApiResponse';
import { uploadToCloudinary } from '../utils/cloudinaryUpload';
import { getRouteParam } from '../utils/routeParam';

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  let imageUrl: string | undefined;
  if (req.file) {
    const uploaded = await uploadToCloudinary(req.file.buffer, 'shopease/categories');
    imageUrl = uploaded.url;
  }
  const category = await CategoryService.create(req.body, imageUrl);
  sendResponse(res, 201, 'Category created', category);
});

export const listCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await CategoryService.findAll();
  sendResponse(res, 200, 'Categories fetched', categories);
});

export const getCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await CategoryService.findBySlug(getRouteParam(req, 'slug'));
  sendResponse(res, 200, 'Category fetched', category);
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  let imageUrl: string | undefined;
  if (req.file) {
    const uploaded = await uploadToCloudinary(req.file.buffer, 'shopease/categories');
    imageUrl = uploaded.url;
  }
  const category = await CategoryService.update(getRouteParam(req, 'id'), req.body, imageUrl);
  sendResponse(res, 200, 'Category updated', category);
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  await CategoryService.delete(getRouteParam(req, 'id'));
  sendResponse(res, 200, 'Category deleted');
});