import { Router } from 'express';
import * as categoryController from '../controllers/category.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { uploadImage } from '../middlewares/upload.middleware';
import {
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.validator';

const router = Router();

/**
 * @swagger
 * /categories:
 *   get:
 *     summary: List all categories
 *     tags: [Categories]
 *     security: []
 *     responses:
 *       200:
 *         description: Categories fetched
 */
router.get('/', categoryController.listCategories);

/**
 * @swagger
 * /categories/{slug}:
 *   get:
 *     summary: Get category by slug
 *     tags: [Categories]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Category fetched
 */
router.get('/:slug', categoryController.getCategory);

/**
 * @swagger
 * /categories:
 *   post:
 *     summary: Create category (Admin)
 *     tags: [Categories]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               parentId: { type: string }
 *               image: { type: string, format: binary }
 *     responses:
 *       201:
 *         description: Category created
 */
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  uploadImage,
  validateBody(createCategorySchema),
  categoryController.createCategory
);

router.patch(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  uploadImage,
  validateBody(updateCategorySchema),
  categoryController.updateCategory
);

router.delete('/:id', authenticate, authorize('ADMIN'), categoryController.deleteCategory);

export default router;