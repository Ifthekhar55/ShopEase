import { z } from 'zod';

const page = z.coerce.number().int().positive().default(1);
const limit = z.coerce.number().int().positive().max(100).default(20);
const blank = (v: unknown) => (v === '' ? undefined : v);

export const adminOrderQuerySchema = z.object({
  page,
  limit,
  search: z.preprocess(blank, z.string().trim().max(100).optional()),
  status: z.preprocess(blank, z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional()),
  paymentStatus: z.preprocess(blank, z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional()),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
});

export const adminProductQuerySchema = z.object({
  page,
  limit,
  search: z.preprocess(blank, z.string().trim().max(100).optional()),
  categoryId: z.preprocess(blank, z.string().optional()),
  status: z.preprocess(blank, z.enum(['active', 'archived', 'low', 'out']).optional()),
  sort: z.enum(['newest', 'name', 'price_asc', 'price_desc', 'stock_asc']).default('newest'),
});

export const adminUserQuerySchema = z.object({
  page,
  limit,
  search: z.preprocess(blank, z.string().trim().max(100).optional()),
  role: z.preprocess(blank, z.enum(['USER', 'ADMIN']).optional()),
});

export const updateUserSchema = z.object({ isActive: z.boolean() });

export type AdminOrderQuery = z.infer<typeof adminOrderQuerySchema>;
export type AdminProductQuery = z.infer<typeof adminProductQuerySchema>;
export type AdminUserQuery = z.infer<typeof adminUserQuerySchema>;
