import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('5000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().default('replace_with_a_long_random_secret'),
  JWT_REFRESH_SECRET: z.string().default('replace_with_another_long_random_secret'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.string().default('587'),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  EMAIL_FROM: z.string().default('ShopEase <support@yourdomain.com>'),
  SSLCOMMERZ_STORE_ID: z.string().default(''),
  SSLCOMMERZ_STORE_PASSWORD: z.string().default(''),
  SSLCOMMERZ_IS_LIVE: z.string().transform((v) => v === 'true').default('false'),
  // One or more frontend origins, comma separated (e.g. production + preview URLs).
  CLIENT_URL: z.string().min(1).default('http://localhost:5173'),
  // Public URL of THIS API (no trailing slash). SSLCommerz calls back to it.
  API_URL: z.string().url().default('http://localhost:5000'),
});

const envSource = {
  ...process.env,
  CLIENT_URL: process.env.CLIENT_URL ?? process.env.FRONTEND_URL,
  DIRECT_URL: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  SMTP_PASS: process.env.SMTP_PASS ?? process.env.SMTP_PASSWORD,
  EMAIL_FROM: process.env.EMAIL_FROM ?? process.env.SMTP_FROM,
  SSLCOMMERZ_STORE_ID: process.env.SSLCOMMERZ_STORE_ID ?? process.env.SSL_STORE_ID,
  SSLCOMMERZ_STORE_PASSWORD: process.env.SSLCOMMERZ_STORE_PASSWORD ?? process.env.SSL_STORE_PASSWORD,
  SSLCOMMERZ_IS_LIVE: process.env.SSLCOMMERZ_IS_LIVE ?? (process.env.SSL_SANDBOX === 'false' ? 'true' : 'false'),
};

const parsed = envSchema.safeParse(envSource);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const stripSlash = (v: string) => v.replace(/\/+$/, '');

export const env = {
  ...parsed.data,
  API_URL: stripSlash(parsed.data.API_URL),
};

/** Every allowed frontend origin (CLIENT_URL may hold a comma-separated list). */
export const clientOrigins: string[] = env.CLIENT_URL.split(',')
  .map((s) => stripSlash(s.trim()))
  .filter(Boolean);

/** The primary frontend URL, used for redirects after payment. */
export const primaryClientUrl: string = clientOrigins[0] ?? 'http://localhost:5173';

if (env.NODE_ENV === 'production') {
  const weak = [env.JWT_ACCESS_SECRET, env.JWT_REFRESH_SECRET].some((s) => s.startsWith('replace_with'));
  if (weak) {
    console.error('❌ JWT secrets are still the defaults. Set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET.');
    process.exit(1);
  }
}
