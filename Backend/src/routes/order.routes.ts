import { Router } from 'express';
import * as orderController from '../controllers/order.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { checkoutSchema } from '../validators/order.validator';

const router = Router();

/**
 * @swagger
 * /orders/checkout:
 *   post:
 *     summary: Create order from cart and get payment URL
 *     tags: [Orders]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [shippingName, shippingPhone, shippingStreet, shippingCity, shippingState, shippingPostal]
 *             properties:
 *               shippingName: { type: string }
 *               shippingPhone: { type: string }
 *               shippingStreet: { type: string }
 *               shippingCity: { type: string }
 *               shippingState: { type: string }
 *               shippingPostal: { type: string }
 *               shippingCountry: { type: string, default: Bangladesh }
 *     responses:
 *       201:
 *         description: Order created, redirect to gatewayUrl
 */
router.post(
  '/checkout',
  authenticate,
  validateBody(checkoutSchema),
  orderController.checkout
);

/**
 * @swagger
 * /orders:
 *   get:
 *     summary: Get current user's orders
 *     tags: [Orders]
 *     responses:
 *       200:
 *         description: Orders fetched
 */
router.get('/', authenticate, orderController.getOrders);

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Get single order
 *     tags: [Orders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Order fetched
 */
router.get('/:id', authenticate, orderController.getOrder);

// SSLCommerz callbacks (no auth — called by SSLCommerz)
router.post('/callback/success', orderController.paymentSuccess);
router.post('/callback/fail', orderController.paymentFail);
router.post('/callback/cancel', orderController.paymentCancel);
router.post('/callback/ipn', orderController.paymentIpn);

export default router;