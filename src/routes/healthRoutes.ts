import { Router, type Request, type Response } from 'express';
import { sequelize } from '../config/database';
import { Category, Product } from '../models';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    await sequelize.authenticate();
    const [products, categories] = await Promise.all([Product.count(), Category.count()]);
    res.json({
      status: 'ok',
      database: 'connected',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      counts: { products, categories },
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      error: err instanceof Error ? err.message : 'Database connection failed',
    });
  }
});

export default router;
