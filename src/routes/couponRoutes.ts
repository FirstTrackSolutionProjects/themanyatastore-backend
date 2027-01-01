import { Router, type Request, type Response } from 'express';
import { Coupon } from '../models';

const router = Router();

export function calculateCouponDiscount(coupon: Coupon, subtotal: number): {
  valid: boolean;
  discountAmount: number;
  error?: string;
} {
  if (!coupon.isActive) return { valid: false, discountAmount: 0, error: 'This coupon is inactive.' };
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return { valid: false, discountAmount: 0, error: 'This coupon has expired.' };
  }
  if (coupon.usageLimit !== null && coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discountAmount: 0, error: 'Coupon usage limit reached.' };
  }
  const minAmount = Number(coupon.minOrderAmount || 0);
  if (subtotal < minAmount) {
    return {
      valid: false,
      discountAmount: 0,
      error: `Minimum order of ₹${minAmount} required for code ${coupon.code}.`,
    };
  }

  let raw =
    coupon.discountType === 'percent'
      ? (subtotal * Number(coupon.discountValue)) / 100
      : Number(coupon.discountValue);

  if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined) {
    raw = Math.min(raw, Number(coupon.maxDiscount));
  }

  const discountAmount = Number(Math.min(raw, subtotal).toFixed(2));
  return { valid: true, discountAmount };
}

// GET /api/coupons/active — public list of active promo offers
router.get('/active', async (_req: Request, res: Response, next) => {
  try {
    const coupons = await Coupon.findAll({
      where: { isActive: true },
      order: [['createdAt', 'DESC']],
    });
    const now = new Date();
    res.json(
      coupons
        .filter((c) => !c.expiresAt || new Date(c.expiresAt) >= now)
        .map((c) => ({
          id: c.id,
          code: c.code,
          description: c.description,
          discountType: c.discountType,
          discountValue: Number(c.discountValue),
          minOrderAmount: Number(c.minOrderAmount),
          maxDiscount: c.maxDiscount !== null ? Number(c.maxDiscount) : null,
        }))
    );
  } catch (err) {
    next(err);
  }
});

// POST /api/coupons/validate
router.post('/validate', async (req: Request, res: Response, next) => {
  try {
    const body = (req.body || {}) as { code?: unknown; subtotal?: unknown };
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    const subtotal = Number(body.subtotal || 0);

    if (!code) {
      res.status(400).json({ error: 'Please enter a coupon code.' });
      return;
    }

    const coupon = await Coupon.findOne({ where: { code } });
    if (!coupon) {
      res.status(404).json({ error: `Coupon code "${code}" not found.` });
      return;
    }

    const result = calculateCouponDiscount(coupon, subtotal);
    if (!result.valid) {
      res.status(400).json({ error: result.error });
      return;
    }

    res.json({
      code: coupon.code,
      description: coupon.description,
      discountAmount: result.discountAmount,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
