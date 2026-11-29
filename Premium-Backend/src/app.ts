import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { clientOrigins } from './config/env';
import { swaggerSpec } from './config/swagger';
import authRoutes from './routes/auth.routes';
import { errorHandler, notFound } from './middlewares/error.middleware';
import { rateLimit, securityHeaders } from './middlewares/security.middleware';
import categoryRoutes from './routes/category.routes';
import productRoutes from './routes/product.routes';
import cartRoutes from './routes/cart.routes';
import wishlistRoutes from './routes/wishlist.routes';
import orderRoutes from './routes/order.routes';
import contactRoutes from './routes/contact.routes';
import profileRoutes from './routes/profile.routes';
import reviewRoutes from './routes/review.routes';
import adminRoutes from './routes/admin.routes';

const app = express();

// Render / Vercel / any reverse proxy: needed for correct client IPs and secure cookies.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(securityHeaders);
app.use(
  cors({
    origin(origin, cb) {
      // Allow same-origin / server-to-server calls (no Origin header) and listed frontends.
      if (!origin || clientOrigins.includes(origin.replace(/\/+$/, ''))) return cb(null, true);
      cb(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get('/', (_req, res) => {
  res.json({
    name: 'ShopEase API',
    version: '1.0.0',
    status: 'running',
    docs: '/api-docs',
    health: '/health',
  });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Throttle credential and form endpoints against brute force / spam.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: 'Too many attempts. Please wait a few minutes and try again.',
});
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 8,
  message: 'You have sent several messages recently. Please try again later.',
});

// API Routes
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/contact', contactLimiter, contactRoutes);
app.use('/api/admin', adminRoutes);
// Review routes define their own full paths (/products/:productId/reviews, /reviews/:id)
app.use('/api', reviewRoutes);

// 404 + error handler (must be last)
app.use(notFound);
app.use(errorHandler);

export default app;
