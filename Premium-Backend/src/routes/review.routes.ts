import { Router } from 'express';
import * as reviewController from '../controllers/review.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { createReviewSchema } from '../validators/review.validator';

const router = Router();

/**
 * @swagger
 * /products/{productId}/reviews:
 *   get:
 *     summary: List reviews for a product
 *     tags: [Reviews]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200:
 *         description: Reviews fetched
 */
router.get('/products/:productId/reviews', reviewController.listReviews);

/**
 * @swagger
 * /products/{productId}/reviews:
 *   post:
 *     summary: Create a review (one per user per product)
 *     tags: [Reviews]
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [rating]
 *             properties:
 *               rating: { type: integer, minimum: 1, maximum: 5 }
 *               comment: { type: string }
 *     responses:
 *       201:
 *         description: Review created
 *       409:
 *         description: Already reviewed
 */
router.post(
  '/products/:productId/reviews',
  authenticate,
  validateBody(createReviewSchema),
  reviewController.createReview
);

/**
 * @swagger
 * /reviews/{id}:
 *   delete:
 *     summary: Delete your own review
 *     tags: [Reviews]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Review deleted
 */
router.delete('/reviews/:id', authenticate, reviewController.deleteReview);

export default router;