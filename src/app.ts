import path from 'path';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { env } from './config/env';
import healthRoutes from './routes/healthRoutes';
import authRoutes from './routes/authRoutes';
import categoryRoutes from './routes/categoryRoutes';
import productRoutes from './routes/productRoutes';
import customerRoutes from './routes/customerRoutes';
import orderRoutes from './routes/orderRoutes';
import partnerRoutes from './routes/partnerRoutes';
import adminRoutes from './routes/adminRoutes';
import contactRoutes from './routes/contactRoutes';
import settingsRoutes from './routes/settingsRoutes';
import zoneRoutes from './routes/zoneRoutes';
import couponRoutes from './routes/couponRoutes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.includes(origin) || !env.isProduction) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS origin not allowed: ${origin}`));
    },
    credentials: true,
  })
);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

app.use(morgan(env.isProduction ? 'combined' : 'dev'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Static assets (for any uploaded/backend-hosted product images)
app.use('/images', express.static(path.join(process.cwd(), 'public', 'images')));

app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'ManyataStore API',
    version: '2.0.0',
    status: 'running',
    health: '/api/health',
  });
});

// Health
app.use('/health', healthRoutes);
app.use('/api/health', healthRoutes);

// Auth (mounted both with and without /api for frontend compatibility)
app.use('/auth', authLimiter, authRoutes);
app.use('/api/auth', authLimiter, authRoutes);

// Public catalog & settings
app.use('/categories', categoryRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/zones', zoneRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/contact', contactRoutes);

// Authenticated customer routes
app.use('/customer', customerRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/orders', orderRoutes);

// Role-protected partner & super admin routes
app.use('/api/partner', partnerRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
