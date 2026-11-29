import { z } from 'zod';

const blankToUndefined = (value: unknown) => (value === '' ? undefined : value);
/** '' / 'null' (multipart form values) clear a nullable field. */
const blankToNull = (value: unknown) => (value === '' || value === 'null' ? null : value);

const optionalNumber = z.preprocess(blankToUndefined, z.coerce.number().positive().optional());

const optionalBoolean = z.preprocess(
  (value) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  },
  z.boolean().optional()
);

const nullableNumber = z.preprocess(blankToNull, z.coerce.number().positive().nullable().optional());
const nullableUrl = z.preprocess(blankToNull, z.string().url().nullable().optional());

/** Multipart forms send arrays as JSON strings. */
const jsonUrlArray = z.preprocess((value) => {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}, z.array(z.string().url()).optional());

const productFields = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(1),
  price: z.coerce.number().positive(),
  discountPrice: nullableNumber,
  stock: z.coerce.number().int().nonnegative().default(0),
  sku: z.string().trim().min(1).max(100),
  categoryId: z.string().min(1),
  model3DUrl: nullableUrl,
  model3DPoster: nullableUrl,
  isFeatured: optionalBoolean,
  isActive: optionalBoolean,
});

export const createProductSchema = productFields.refine(
  (p) => p.discountPrice == null || p.discountPrice < p.price,
  { message: 'discountPrice: must be lower than the regular price', path: ['discountPrice'] }
);

/** Partial update. `existingImages` lists the current image URLs to keep (anything else is removed). */
export const updateProductSchema = productFields.partial().extend({ existingImages: jsonUrlArray });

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
