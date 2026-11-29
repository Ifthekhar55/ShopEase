import { z } from 'zod';

// Admin forms are multipart (image upload), so booleans and blanks arrive as strings.
const optionalBoolean = z.preprocess((value) => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
}, z.boolean().optional());

const nullableId = z.preprocess((value) => (value === '' || value === 'null' ? null : value), z.string().nullable().optional());

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(50),
  description: z.string().trim().max(300).optional(),
  parentId: nullableId,
  isActive: optionalBoolean,
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
