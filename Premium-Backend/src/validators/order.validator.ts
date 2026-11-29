import { z } from 'zod';

export const checkoutSchema = z.object({
  shippingName: z.string().trim().min(2),
  shippingPhone: z.string().trim().min(10),
  shippingStreet: z.string().trim().min(5),
  shippingCity: z.string().trim().min(2),
  shippingState: z.string().trim().min(2),
  shippingPostal: z.string().trim().min(4),
  shippingCountry: z.string().trim().min(1).default('Bangladesh'),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
