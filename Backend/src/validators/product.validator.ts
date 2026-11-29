import { z } from 'zod';

const optionalNumber = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.coerce.number().positive().optional()
);

const optionalUrl = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().url().optional()
);

const optionalBoolean = z.preprocess(
  (value) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  },
  z.boolean().optional()
);

export const createProductSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().min(1),
  price: z.coerce.number().positive(),
  discountPrice: optionalNumber,
  stock: z.coerce.number().int().nonnegative().default(0),
  sku: z.string().min(1).max(100),
  categoryId: z.string().min(1),
  model3DUrl: optionalUrl,
  model3DPoster: optionalUrl,
  isFeatured: optionalBoolean,
  isActive: optionalBoolean,
});

export const updateProductSchema = createProductSchema.partial();

export const productQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(12),
  search: z.string().optional(),
  category: z.string().optional(),
  minPrice: optionalNumber,
  maxPrice: optionalNumber,
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'rating']).default('newest'),
  featured: optionalBoolean,
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductQueryInput = z.infer<typeof productQuerySchema>;