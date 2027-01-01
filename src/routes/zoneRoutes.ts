import { Router, type Request, type Response } from 'express';
import { ServiceZone } from '../models';

const router = Router();

// GET /api/zones — list all serviceable zones (public)
router.get('/', async (_req: Request, res: Response, next) => {
  try {
    const zones = await ServiceZone.findAll({
      where: { isServiceable: true },
      order: [['etaMinutes', 'ASC'], ['areaName', 'ASC']],
    });
    res.json(zones);
  } catch (err) {
    next(err);
  }
});

// GET /api/zones/check?pincode=700001
router.get('/check', async (req: Request, res: Response, next) => {
  try {
    const pincode = typeof req.query.pincode === 'string' ? req.query.pincode.trim() : '';
    if (!/^\d{6}$/.test(pincode)) {
      res.status(400).json({ error: 'Please enter a valid 6-digit pincode.' });
      return;
    }

    const zone = await ServiceZone.findOne({ where: { pincode } });
    if (!zone || !zone.isServiceable) {
      res.json({
        serviceable: false,
        pincode,
        message: 'Sorry, we do not deliver to this pincode yet.',
      });
      return;
    }

    res.json({
      serviceable: true,
      pincode: zone.pincode,
      areaName: zone.areaName,
      city: zone.city,
      etaMinutes: zone.etaMinutes,
      message: `Express delivery in ${zone.etaMinutes} mins to ${zone.areaName}, ${zone.city}`,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
