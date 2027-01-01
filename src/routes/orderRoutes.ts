import { Router, type Request, type Response } from 'express';
import { Order, OrderItem, Product, Referral, User, sequelize } from '../models';
import { authenticate } from '../middleware/auth';
import { generateOrderNumber } from '../utils/helpers';
import { getSettingsMap } from '../utils/settings';

const router = Router();

router.use(authenticate);

// GET /api/orders (returns current user's orders)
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

// POST /api/orders (atomic transaction: validates stock, decrements stock, computes totals server-side, rewards referral on first order)
router.post('/', async (req: Request, res: Response, next) => {
  try {
    const body = (req.body || {}) as {
      items?: Array<{ productId?: number; quantity?: number }>;
      shippingAddress?: unknown;
      shippingCity?: unknown;
      shippingPincode?: unknown;
      customerPhone?: unknown;
      paymentMethod?: unknown;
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

    const settings = await getSettingsMap();
    const freeDeliveryThreshold = Number(settings.freeDeliveryThreshold) || 499;
    const standardDeliveryFee = Number(settings.deliveryFee) || 40;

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

      const deliveryFee = subtotal >= freeDeliveryThreshold ? 0 : standardDeliveryFee;
      const total = Number((subtotal + deliveryFee).toFixed(2));

      const order = await Order.create(
        {
          orderNumber: generateOrderNumber(),
          customerId: req.user!.id,
          status: 'placed',
          paymentMethod: body.paymentMethod === 'online_pending' ? 'online_pending' : 'cod',
          paymentStatus: 'pending',
          shippingAddress,
          shippingCity: typeof body.shippingCity === 'string' ? body.shippingCity.trim() || null : null,
          shippingPincode: typeof body.shippingPincode === 'string' ? body.shippingPincode.trim() || null : null,
          customerPhone:
            typeof body.customerPhone === 'string' && body.customerPhone.trim()
              ? body.customerPhone.trim()
              : req.user!.phone ?? null,
          subtotal,
          deliveryFee,
          total,
          notes: typeof body.notes === 'string' ? body.notes.trim() || null : null,
        },
        { transaction: t }
      );

      for (const rec of itemRecords) {
        await OrderItem.create({ orderId: order.id, ...rec }, { transaction: t });
      }

      // Credit referral reward on the referred user's first order
      const pendingReferral = await Referral.findOne({
        where: { referredUserId: req.user!.id, rewarded: false },
        transaction: t,
      });
      if (pendingReferral) {
        pendingReferral.rewarded = true;
        pendingReferral.rewardedAt = new Date();
        await pendingReferral.save({ transaction: t });

        await User.increment('rewardPoints', {
          by: pendingReferral.referrerPoints,
          where: { id: pendingReferral.referrerId },
          transaction: t,
        });
        await User.increment('rewardPoints', {
          by: pendingReferral.referredPoints,
          where: { id: req.user!.id },
          transaction: t,
        });
      }

      return Order.findByPk(order.id, {
        include: [{ model: OrderItem, as: 'items' }],
        transaction: t,
      });
    });

    res.status(201).json(createdOrder);
  } catch (err) {
    next(err);
  }
});

export default router;
