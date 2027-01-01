import path from 'path';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import morgan from 'morgan';

import { CORS_ORIGINS } from './config';
import healthRoutes from './routes/healthRoutes';
import productRoutes from './routes/productRoutes';
import categoryRoutes from './routes/categoryRoutes';
import orderRoutes from './routes/orderRoutes';
import contactRoutes from './routes/contactRoutes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

const app = express();

// CORS configured for Vite frontend on http://localhost:3000
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || CORS_ORIGINS.includes(origin)) {
        callback(null, true);
        return;
      }
      // Permissive in local dev; tighten in production via CORS_ORIGINS
      callback(null, true);
    },
    credentials: true,
  })
);

app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static assets (resolved from cwd so it works in both dev and dist/)
app.use('/images', express.static(path.join(process.cwd(), 'public', 'images')));

// Root route
app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'ManayaStore Backend API',
    status: 'running',
    endpoints: {
      health: '/api/health',
      products: '/api/products',
      categories: '/categories (also /api/categories)',
      banners: '/api/banners',
      orders: '/api/orders',
      contact: '/api/contact',
    },
  });
});

// Core routes demanded by the current frontend (src/api.ts)
app.use('/api/products', productRoutes);
app.use('/categories', categoryRoutes);      // Matches fetchCategories() in src/api.ts
app.use('/api/categories', categoryRoutes);  // Consistent /api alias

// Health check
app.use('/health', healthRoutes);
app.use('/api/health', healthRoutes);

// Ready for upcoming frontend pages
app.get('/api/banners', (_req: Request, res: Response) => {
  res.json([]);
});
app.use('/api/orders', orderRoutes);
app.use('/api/contact', contactRoutes);

// 404 & Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
