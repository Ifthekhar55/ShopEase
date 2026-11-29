import { Router } from 'express';
import * as productController from '../controllers/product.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { uploadImages } from '../middlewares/upload.middleware';
import {
  createProductSchema,
  updateProductSchema,
} from '../validators/product.validator';

const router = Router();

/**
 * @swagger
 * /products:
 *   get:
 *     summary: List products with pagination, search, filter
 *     tags: [Products]
 *     security: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 12 }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string, description: "Category slug" }
 *       - in: query
 *         name: minPrice
 *         schema: { type: number }
 *       - in: query
 *         name: maxPrice
 *         schema: { type: number }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [newest, price_asc, price_desc, rating] }
 *       - in: query
 *         name: featured
 *         schema: { type: boolean }
 *     responses:
 *       200:
 *         description: Products fetched
 */
router.get('/', productController.listProducts);

/**
 * @swagger
 * /products/{slug}:
 *   get:
 *     summary: Get product details by slug
 *     tags: [Products]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Product fetched
 *       404:
 *         description: Product not found
 */
router.get('/:slug', productController.getProduct);

/**
 * @swagger
 * /products:
 *   post:
 *     summary: Create product (Admin)
 *     tags: [Products]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, description, price, stock, sku, categoryId]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               price: { type: number }
 *               discountPrice: { type: number }
 *               stock: { type: integer }
 *               sku: { type: string }
 *               categoryId: { type: string }
 *               model3DUrl: { type: string, description: "URL to .glb/.gltf file" }
 *               model3DPoster: { type: string, description: "Preview image URL" }
 *               isFeatured: { type: boolean }
 *               images:
 *                 type: array
 *                 items: { type: string, format: binary }
 *     responses:
 *       201:
 *         description: Product created
 */
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  uploadImages,
  validateBody(createProductSchema),
  productController.createProduct
);

router.patch(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  uploadImages,
  validateBody(updateProductSchema),
  productController.updateProduct
);

router.delete('/:id', authenticate, authorize('ADMIN'), productController.deleteProduct);

export default router;