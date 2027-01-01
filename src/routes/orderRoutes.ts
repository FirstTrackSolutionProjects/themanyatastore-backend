import { Router, type Request, type Response } from 'express';
import { Coupon, Order, OrderItem, Product, Referral, ServiceZone, User, sequelize } from '../models';
import { authenticate } from '../middleware/auth';
import { generateOrderNumber } from '../utils/helpers';
import { getSettingsMap } from '../utils/settings';
import { calculateCouponDiscount } from './couponRoutes';

const router = Router();
router.use(authenticate);

// GET /api/orders
router.get('/', async (req: Request, res: Response, next) => {
  try {
    const orders = await Order.findAll({
      where: { customerId: req.user!.id },
      include: [{ model: OrderItem, as: 'items' }],
      order: [['createdAt', 'DESC']],
    });
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// POST /api/orders (atomic transaction: validates stock, decrements stock, applies coupon, computes handling/delivery/ETA server-side)
router.post('/', async (req: Request, res: Response, next) => {
  try {
    const body = (req.body || {}) as {
      items?: Array<{ productId?: number; quantity?: number }>;
      shippingAddress?: unknown;
      shippingCity?: unknown;
      shippingPincode?: unknown;
      customerPhone?: unknown;
      paymentMethod?: unknown;
      couponCode?: unknown;
      deliverySlot?: unknown;
      notes?: unknown;
    };

    if (!Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({ error: 'Order must contain at least one item.' });
      return;
    }

    const shippingAddress = typeof body.shippingAddress === 'string' ? body.shippingAddress.trim() : '';
    if (shippingAddress.length < 5) {
      res.status(400).json({ error: 'Please provide a valid delivery address.' });
      return;
    }

    const shippingPincode = typeof body.shippingPincode === 'string' ? body.shippingPincode.trim() : null;
    const settings = await getSettingsMap();
    const freeDeliveryThreshold = Number(settings.freeDeliveryThreshold) || 499;
    const standardDeliveryFee = Number(settings.deliveryFee) || 40;
    const handlingFee = Number(settings.handlingFee) || 0;
    let estimatedEtaMinutes = Number(settings.defaultEtaMinutes) || 15;

    if (shippingPincode && /^\d{6}$/.test(shippingPincode)) {
      const zone = await ServiceZone.findOne({ where: { pincode: shippingPincode, isServiceable: true } });
      if (zone) estimatedEtaMinutes = zone.etaMinutes;
    }

    const deliverySlot =
      typeof body.deliverySlot === 'string' && body.deliverySlot.trim()
        ? body.deliverySlot.trim()
        : `Express (${estimatedEtaMinutes} mins)`;

    const createdOrder = await sequelize.transaction(async (t) => {
      let subtotal = 0;
      const itemRecords: Array<{
        productId: number;
        partnerId: number | null;
        productName: string;
        unit: string | null;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
      }> = [];

      for (const input of body.items!) {
        const productId = Number(input.productId);
        const quantity = Number(input.quantity);

        if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
          const err = new Error('Invalid product or quantity in cart.') as Error & { statusCode: number };
          err.statusCode = 400;
          throw err;
        }

        const product = await Product.findByPk(productId, { transaction: t, lock: t.LOCK.UPDATE });
        if (!product || !product.isActive) {
          const err = new Error(`Product #${productId} is no longer available.`) as Error & { statusCode: number };
          err.statusCode = 400;
          throw err;
        }
        if (product.stock < quantity) {
          const err = new Error(`Insufficient stock for ${product.name} (available: ${product.stock}).`) as Error & {
            statusCode: number;
          };
          err.statusCode = 409;
          throw err;
        }

        const unitPrice = Number(product.salePrice ?? product.price);
        const lineTotal = Number((unitPrice * quantity).toFixed(2));
        subtotal += lineTotal;

        product.stock -= quantity;
        await product.save({ transaction: t });

        itemRecords.push({
          productId: product.id,
          partnerId: product.partnerId ?? null,
          productName: product.name,
          unit: product.unit ?? null,
          unitPrice,
          quantity,
          lineTotal,
        });
      }

      let discountAmount = 0;
      let appliedCouponCode: string | null = null;
      const rawCode = typeof body.couponCode === 'string' ? body.couponCode.trim().toUpperCase() : '';
      if (rawCode) {
        const coupon = await Coupon.findOne({ where: { code: rawCode }, transaction: t, lock: t.LOCK.UPDATE });
        if (!coupon) {
          const err = new Error(`Coupon "${rawCode}" is invalid.`) as Error & { statusCode: number };
          err.statusCode = 400;
          throw err;
        }
        const check = calculateCouponDiscount(coupon, subtotal);
        if (!check.valid) {
          const err = new Error(check.error || 'Coupon cannot be applied.') as Error & { statusCode: number };
          err.statusCode = 400;
          throw err;
        }
        discountAmount = check.discountAmount;
        appliedCouponCode = coupon.code;
        coupon.usedCount += 1;
        await coupon.save({ transaction: t });
      }

      const deliveryFee = subtotal >= freeDeliveryThreshold ? 0 : standardDeliveryFee;
      const total = Number(Math.max(0, subtotal - discountAmount + deliveryFee + handlingFee).toFixed(2));

      const order = await Order.create(
        {
          orderNumber: generateOrderNumber(),
          customerId: req.user!.id,
          status: 'placed',
          paymentMethod: body.paymentMethod === 'online_pending' ? 'online_pending' : 'cod',
          paymentStatus: 'pending',
          shippingAddress,
          shippingCity: typeof body.shippingCity === 'string' ? body.shippingCity.trim() || null : null,
          shippingPincode,
          customerPhone:
            typeof body.customerPhone === 'string' && body.customerPhone.trim()
              ? body.customerPhone.trim()
              : req.user!.phone ?? null,
          subtotal,
          deliveryFee,
          handlingFee,
          discountAmount,
          couponCode: appliedCouponCode,
          deliverySlot,
          estimatedEtaMinutes,
          total,
          notes: typeof body.notes === 'string' ? body.notes.trim() || null : null,
        },
        { transaction: t }
      );

      for (const rec of itemRecords) {
        await OrderItem.create({ orderId: order.id, ...rec }, { transaction: t });
      }

      // Credit referral reward on first order
      const pendingReferral = await Referral.findOne({
        where: { referredUserId: req.user!.id, rewarded: false },
        transaction: t,
      });
      if (pendingReferral) {
        pendingReferral.rewarded = true;
        pendingReferral.rewardedAt = new Date();
        await pendingReferral.save({ transaction: t });

        await User.increment('rewardPoints', { by: pendingReferral.referrerPoints, where: { id: pendingReferral.referrerId }, transaction: t });
        await User.increment('rewardPoints', { by: pendingReferral.referredPoints, where: { id: req.user!.id }, transaction: t });
      }

      return Order.findByPk(order.id, { include: [{ model: OrderItem, as: 'items' }], transaction: t });
    });

    res.status(201).json(createdOrder);
  } catch (err) {
    next(err);
  }
});

export default router;
