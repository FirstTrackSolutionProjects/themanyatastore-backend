import { Router, type Request, type Response } from 'express';
import { Address, Order, OrderItem, Referral, User } from '../models';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// GET /customer/referrals (also /api/customer/referrals)
router.get('/referrals', async (req: Request, res: Response, next) => {
  try {
    const userId = req.user!.id;
    const user = await User.findByPk(userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const referrals = await Referral.findAll({
      where: { referrerId: userId },
      include: [{ model: User, as: 'referredUser', attributes: ['id', 'name', 'createdAt'] }],
      order: [['createdAt', 'DESC']],
    });

    const earnedCount = referrals.filter((r) => r.rewarded).length;
    const earnedPoints = referrals
      .filter((r) => r.rewarded)
      .reduce((sum, r) => sum + r.referrerPoints, 0);

    res.json({
      referralCode: user.referralCode || '',
      totalInvited: referrals.length,
      earnedCount,
      earnedPoints: earnedPoints || user.rewardPoints || 0,
      referrals: referrals.map((r) => ({
        id: r.id,
        name: r.referredUser?.name || 'ManyataStore member',
        createdAt: r.createdAt,
        rewarded: r.rewarded,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/customer/dashboard
router.get('/dashboard', async (req: Request, res: Response, next) => {
  try {
    const userId = req.user!.id;
    const [user, orders, referralCount] = await Promise.all([
      User.findByPk(userId, { attributes: ['id', 'name', 'email', 'phone', 'role', 'referralCode', 'rewardPoints', 'createdAt'] }),
      Order.findAll({
        where: { customerId: userId },
        include: [{ model: OrderItem, as: 'items' }],
        order: [['createdAt', 'DESC']],
      }),
      Referral.count({ where: { referrerId: userId } }),
    ]);

    const totalSpent = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total), 0);

    res.json({
      profile: user,
      stats: {
        totalOrders: orders.length,
        activeOrders: orders.filter((o) => ['placed', 'confirmed', 'packed', 'shipped'].includes(o.status)).length,
        deliveredOrders: orders.filter((o) => o.status === 'delivered').length,
        totalSpent,
        rewardPoints: user?.rewardPoints ?? 0,
        referralCount,
      },
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        shippingAddress: o.shippingAddress,
        shippingCity: o.shippingCity,
        shippingPincode: o.shippingPincode,
        subtotal: Number(o.subtotal),
        deliveryFee: Number(o.deliveryFee),
        total: Number(o.total),
        createdAt: o.createdAt,
        items: (o.items || []).map((i) => ({
          id: i.id,
          productId: i.productId,
          productName: i.productName,
          unit: i.unit,
          unitPrice: Number(i.unitPrice),
          quantity: i.quantity,
          lineTotal: Number(i.lineTotal),
        })),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/customer/profile
router.put('/profile', async (req: Request, res: Response, next) => {
  try {
    const body = (req.body || {}) as { name?: unknown; phone?: unknown };
    const user = await User.findByPk(req.user!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    if (typeof body.name === 'string' && body.name.trim().length >= 2) {
      user.name = body.name.trim();
    }
    if (body.phone !== undefined) {
      user.phone = typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : null;
    }
    await user.save();

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      referralCode: user.referralCode,
      rewardPoints: user.rewardPoints,
    });
  } catch (err) {
    next(err);
  }
});


// GET /api/customer/addresses
router.get('/addresses', async (req: Request, res: Response, next) => {
  try {
    const addresses = await Address.findAll({
      where: { userId: req.user!.id },
      order: [['isDefault', 'DESC'], ['createdAt', 'DESC']],
    });
    res.json(addresses);
  } catch (err) {
    next(err);
  }
});

// POST /api/customer/addresses
router.post('/addresses', async (req: Request, res: Response, next) => {
  try {
    const body = (req.body || {}) as {
      label?: unknown;
      line1?: unknown;
      landmark?: unknown;
      city?: unknown;
      pincode?: unknown;
      phone?: unknown;
      isDefault?: unknown;
    };
    const line1 = typeof body.line1 === 'string' ? body.line1.trim() : '';
    const city = typeof body.city === 'string' ? body.city.trim() : '';
    const pincode = typeof body.pincode === 'string' ? body.pincode.trim() : '';

    if (line1.length < 5 || !city || !/^\d{6}$/.test(pincode)) {
      res.status(400).json({ error: 'Please provide a valid address line, city, and 6-digit pincode.' });
      return;
    }

    const isDefault = Boolean(body.isDefault);
    if (isDefault) {
      await Address.update({ isDefault: false }, { where: { userId: req.user!.id } });
    }

    const created = await Address.create({
      userId: req.user!.id,
      label: typeof body.label === 'string' && body.label.trim() ? body.label.trim() : 'Home',
      line1,
      landmark: typeof body.landmark === 'string' && body.landmark.trim() ? body.landmark.trim() : null,
      city,
      pincode,
      phone: typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : null,
      isDefault,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/customer/addresses/:id
router.delete('/addresses/:id', async (req: Request, res: Response, next) => {
  try {
    const addr = await Address.findOne({ where: { id: Number(req.params.id), userId: req.user!.id } });
    if (!addr) {
      res.status(404).json({ error: 'Address not found.' });
      return;
    }
    await addr.destroy();
    res.json({ message: 'Address removed.', id: addr.id });
  } catch (err) {
    next(err);
  }
});

export default router;
