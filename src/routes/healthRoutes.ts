import { Router, type Request, type Response } from 'express';
import { readJson } from '../utils/store';
import type { Category, Product } from '../types';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const products = readJson<Product>('products.json');
  const categories = readJson<Category>('categories.json');
  res.json({
    status: 'ok',
    service: 'themanyatastore-backend',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    counts: {
      products: products.length,
      categories: categories.length,
    },
  });
});

export default router;
