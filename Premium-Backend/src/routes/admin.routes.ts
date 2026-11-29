import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { updateOrderStatusSchema, updateUserSchema } from '../validators/admin.validator';
import * as admin from '../controllers/admin.controller';

const router = Router();

// Everything under /api/admin is restricted to administrators.
router.use(authenticate, authorize('ADMIN'));

router.get('/stats', admin.getStats);

router.get('/orders', admin.listOrders);
router.get('/orders/:id', admin.getOrder);
router.patch('/orders/:id/status', validateBody(updateOrderStatusSchema), admin.updateOrderStatus);

// Includes archived products (the public /products endpoint hides them).
router.get('/products', admin.listProducts);
router.get('/categories', admin.listCategories);

router.get('/users', admin.listUsers);
router.patch('/users/:id', validateBody(updateUserSchema), admin.updateUser);

export default router;
