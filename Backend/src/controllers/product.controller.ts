import { Request, Response } from 'express';
import { ProductService } from '../services/product.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendResponse } from '../utils/ApiResponse';
import { uploadToCloudinary } from '../utils/cloudinaryUpload';
import { getRouteParam } from '../utils/routeParam';
import { productQuerySchema } from '../validators/product.validator';
import { ApiError } from '../utils/ApiError';

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[]) || [];
  const imageUrls: string[] = [];

  for (const file of files) {
    const uploaded = await uploadToCloudinary(file.buffer, 'shopease/products');
    imageUrls.push(uploaded.url);
  }

  const product = await ProductService.create(req.body, imageUrls);
  sendResponse(res, 201, 'Product created', product);
});

export const listProducts = asyncHandler(async (req: Request, res: Response) => {
  const parsedQuery = productQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    throw new ApiError(
      400,
      parsedQuery.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join(', ')
    );
  }
  const query = parsedQuery.data;
  const result = await ProductService.findAll(query);
  sendResponse(res, 200, 'Products fetched', result);
});

export const getProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await ProductService.findBySlug(getRouteParam(req, 'slug'));
  sendResponse(res, 200, 'Product fetched', product);
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[]) || [];
  let imageUrls: string[] | undefined;

  if (files.length > 0) {
    imageUrls = [];
    for (const file of files) {
      const uploaded = await uploadToCloudinary(file.buffer, 'shopease/products');
      imageUrls.push(uploaded.url);
    }
  }

  const product = await ProductService.update(getRouteParam(req, 'id'), req.body, imageUrls);
  sendResponse(res, 200, 'Product updated', product);
});

export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  await ProductService.delete(getRouteParam(req, 'id'));
  sendResponse(res, 200, 'Product deleted');
});