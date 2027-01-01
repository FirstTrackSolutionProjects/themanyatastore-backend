import { Router, type Request, type Response } from 'express';
import { getSettingsMap } from '../utils/settings';

const router = Router();

// GET /api/settings (public storefront configuration)
router.get('/', async (_req: Request, res: Response, next) => {
  try {
    res.json(await getSettingsMap());
  } catch (err) {
    next(err);
  }
});

export default router;
