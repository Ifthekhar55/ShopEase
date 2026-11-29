import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  subject: z.string().trim().max(120).optional().default(''),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
});

export type ContactInput = z.infer<typeof contactSchema>;
