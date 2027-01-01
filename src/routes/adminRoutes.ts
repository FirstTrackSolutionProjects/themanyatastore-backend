import { Router, type Request, type Response } from 'express';
import {
  Category,
  Coupon,
  ServiceZone,
  ContactMessage,
  Order,
  OrderItem,
  PartnerProfile,
  PartnerTicket,
  Product,
  SiteSetting,
  User,
} from '../models';
import { authenticate, authorize } from '../middleware/auth';
import { slugify } from '../utils/helpers';
import { serializeCategory, serializeProduct } from '../utils/serializers';
import { DEFAULT_SETTINGS, getSettingsMap } from '../utils/settings';
import type { OrderStatus, PartnerApprovalStatus, TicketStatus } from '../types';

const router = Router();

router.use(authenticate, authorize('super_admin'));

// GET /api/admin/overview
router.get('/overview', async (_req: Request, res: Response, next) => {
  try {
    const [
      customersCount,
      partnersCount,
      pendingPartnersCount,
      productsCount,
      lowStockCount,
      orders,
      openTicketsCount,
      unreadMessagesCount,
    ] = await Promise.all([
      User.count({ where: { role: 'customer' } }),
      User.count({ where: { role: 'partner' } }),
      PartnerProfile.count({ where: { approvalStatus: 'pending' } }),
      Product.count(),
      Product.count({ where: { isActive: true, stock: 0 } }),
      Order.findAll({ attributes: ['id', 'status', 'total'] }),
      PartnerTicket.count({ where: { status: ['open', 'in_progress'] } }),
      ContactMessage.count({ where: { isRead: false } }),
    ]);

    const nonCancelled = orders.filter((o) => o.status !== 'cancelled');
    const totalRevenue = nonCancelled.reduce((sum, o) => sum + Number(o.total), 0);

    const statusCounts: Record<string, number> = {};
    for (const order of orders) {
      statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
    }

    res.json({
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalOrders: orders.length,
      customersCount,
      partnersCount,
      pendingPartnersCount,
      productsCount,
      outOfStockCount: lowStockCount,
      openTicketsCount,
      unreadMessagesCount,
      ordersByStatus: statusCounts,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/partners — all partners with product counts, sales & tickets
router.get('/partners', async (_req: Request, res: Response, next) => {
  try {
    const partners = await User.findAll({
      where: { role: 'partner' },
      attributes: ['id', 'name', 'email', 'phone', 'isActive', 'createdAt'],
      include: [{ model: PartnerProfile, as: 'partnerProfile' }],
      order: [['createdAt', 'DESC']],
    });

    const [allProducts, allOrderItems, allTickets] = await Promise.all([
      Product.findAll({ attributes: ['id', 'partnerId', 'isActive', 'stock'] }),
      OrderItem.findAll({
        include: [{ model: Order, as: 'order', attributes: ['status'] }],
      }),
      PartnerTicket.findAll({ attributes: ['id', 'partnerId', 'status'] }),
    ]);

    const enriched = partners.map((p) => {
      const products = allProducts.filter((pr) => pr.partnerId === p.id);
      const sales = allOrderItems.filter(
        (item) => item.partnerId === p.id && item.order && item.order.status !== 'cancelled'
      );
      const revenue = sales.reduce((sum, item) => sum + Number(item.lineTotal), 0);
      const tickets = allTickets.filter((t) => t.partnerId === p.id);

      return {
        id: p.id,
        name: p.name,
        email: p.email,
        phone: p.phone,
        isActive: p.isActive,
        createdAt: p.createdAt,
        profile: p.partnerProfile,
        metrics: {
          productCount: products.length,
          activeProducts: products.filter((pr) => pr.isActive).length,
          unitsSold: sales.reduce((sum, s) => sum + s.quantity, 0),
          revenue: Number(revenue.toFixed(2)),
          openTickets: tickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length,
        },
      };
    });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/partners/:userId/status
router.patch('/partners/:userId/status', async (req: Request, res: Response, next) => {
  try {
    const userId = Number(req.params.userId);
    const body = (req.body || {}) as { approvalStatus?: unknown; adminNotes?: unknown };
    const status = String(body.approvalStatus) as PartnerApprovalStatus;

    if (!['pending', 'approved', 'suspended'].includes(status)) {
      res.status(400).json({ error: 'Invalid approval status.' });
      return;
    }

    const profile = await PartnerProfile.findOne({ where: { userId } });
    if (!profile) {
      res.status(404).json({ error: 'Partner profile not found.' });
      return;
    }

    profile.approvalStatus = status;
    if (status === 'approved') profile.approvedAt = new Date();
    if (typeof body.adminNotes === 'string') profile.adminNotes = body.adminNotes.trim();
    await profile.save();

    res.json(profile);
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/products — all products with creator partner info
router.get('/products', async (req: Request, res: Response, next) => {
  try {
    const where: Record<string, unknown> = {};
    if (req.query.partnerId && /^\d+$/.test(String(req.query.partnerId))) {
      where.partnerId = Number(req.query.partnerId);
    }

    const products = await Product.findAll({
      where,
      include: [
        { model: Category, as: 'category' },
        {
          model: User,
          as: 'partner',
          attributes: ['id', 'name', 'email'],
          include: [{ model: PartnerProfile, as: 'partnerProfile', attributes: ['businessName', 'approvalStatus'] }],
        },
      ],
      order: [['updatedAt', 'DESC']],
    });

    res.json(products.map(serializeProduct));
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/products/:id — toggle active, featured, price, stock
router.patch('/products/:id', async (req: Request, res: Response, next) => {
  try {
    const product = await Product.findByPk(Number(req.params.id));
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (body.isActive !== undefined) product.isActive = Boolean(body.isActive);
    if (body.isFeatured !== undefined) product.isFeatured = Boolean(body.isFeatured);
    if (body.price !== undefined) product.price = Number(body.price);
    if (body.stock !== undefined) product.stock = Number(body.stock);
    if (body.categoryId !== undefined) product.categoryId = body.categoryId ? Number(body.categoryId) : null;

    await product.save();
    const full = await Product.findByPk(product.id, {
      include: [
        { model: Category, as: 'category' },
        {
          model: User,
          as: 'partner',
          attributes: ['id', 'name', 'email'],
          include: [{ model: PartnerProfile, as: 'partnerProfile', attributes: ['businessName'] }],
        },
      ],
    });
    res.json(serializeProduct(full!));
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/orders
router.get('/orders', async (_req: Request, res: Response, next) => {
  try {
    const orders = await Order.findAll({
      include: [
        { model: User, as: 'customer', attributes: ['id', 'name', 'email', 'phone'] },
        {
          model: OrderItem,
          as: 'items',
          include: [{ model: User, as: 'partner', attributes: ['id', 'name'] }],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/orders/:id/status
router.patch('/orders/:id/status', async (req: Request, res: Response, next) => {
  try {
    const status = String((req.body as { status?: unknown })?.status) as OrderStatus;
    if (!['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'].includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const order = await Order.findByPk(Number(req.params.id));
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    order.status = status;
    if (status === 'delivered') {
      order.paymentStatus = 'paid';
    }
    await order.save();
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// Categories management
router.post('/categories', async (req: Request, res: Response, next) => {
  try {
    const body = (req.body || {}) as { name?: unknown; imageUrl?: unknown; isVisible?: unknown };
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const category = await Category.create({
      name,
      slug: slugify(name),
      imageUrl: typeof body.imageUrl === 'string' && body.imageUrl.trim() ? body.imageUrl.trim() : null,
      isVisible: body.isVisible !== undefined ? Boolean(body.isVisible) : true,
    });
    res.status(201).json(serializeCategory(category));
  } catch (err) {
    next(err);
  }
});

router.patch('/categories/:id', async (req: Request, res: Response, next) => {
  try {
    const category = await Category.findByPk(Number(req.params.id));
    if (!category) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const body = (req.body || {}) as { name?: unknown; isVisible?: unknown; imageUrl?: unknown; sortOrder?: unknown };
    if (typeof body.name === 'string' && body.name.trim()) {
      category.name = body.name.trim();
      category.slug = slugify(category.name);
    }
    if (body.isVisible !== undefined) category.isVisible = Boolean(body.isVisible);
    if (body.imageUrl !== undefined) {
      category.imageUrl = typeof body.imageUrl === 'string' && body.imageUrl.trim() ? body.imageUrl.trim() : null;
    }
    if (body.sortOrder !== undefined) category.sortOrder = Number(body.sortOrder) || 0;
    await category.save();
    res.json(serializeCategory(category));
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/tickets
router.get('/tickets', async (_req: Request, res: Response, next) => {
  try {
    const tickets = await PartnerTicket.findAll({
      include: [
        {
          model: User,
          as: 'partner',
          attributes: ['id', 'name', 'email'],
          include: [{ model: PartnerProfile, as: 'partnerProfile', attributes: ['businessName'] }],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json(tickets);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/tickets/:id
router.patch('/tickets/:id', async (req: Request, res: Response, next) => {
  try {
    const ticket = await PartnerTicket.findByPk(Number(req.params.id));
    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    const body = (req.body || {}) as { status?: unknown; adminReply?: unknown };
    if (body.status !== undefined) {
      const nextStatus = String(body.status) as TicketStatus;
      if (!['open', 'in_progress', 'resolved', 'closed'].includes(nextStatus)) {
        res.status(400).json({ error: 'Invalid ticket status.' });
        return;
      }
      ticket.status = nextStatus;
      if (nextStatus === 'resolved' || nextStatus === 'closed') {
        ticket.resolvedAt = new Date();
      }
    }
    if (typeof body.adminReply === 'string') {
      ticket.adminReply = body.adminReply.trim();
    }
    await ticket.save();
    res.json(ticket);
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/contacts
router.get('/contacts', async (_req: Request, res: Response, next) => {
  try {
    const messages = await ContactMessage.findAll({ order: [['createdAt', 'DESC']] });
    res.json(messages);
  } catch (err) {
    next(err);
  }
});

router.patch('/contacts/:id/read', async (req: Request, res: Response, next) => {
  try {
    const msg = await ContactMessage.findByPk(Number(req.params.id));
    if (!msg) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    msg.isRead = true;
    await msg.save();
    res.json(msg);
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/settings
router.get('/settings', async (_req: Request, res: Response, next) => {
  try {
    res.json(await getSettingsMap());
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/settings
router.put('/settings', async (req: Request, res: Response, next) => {
  try {
    const updates = (req.body || {}) as Record<string, unknown>;
    const defaultsByKey = new Map(DEFAULT_SETTINGS.map((d) => [d.key, d]));

    for (const [key, rawValue] of Object.entries(updates)) {
      if (rawValue === undefined) continue;
      const def = defaultsByKey.get(key);
      const type = def?.type || (typeof rawValue === 'number' ? 'number' : typeof rawValue === 'boolean' ? 'boolean' : 'string');
      const value = type === 'json' ? JSON.stringify(rawValue) : String(rawValue);

      await SiteSetting.upsert({
        key,
        value,
        type,
        description: def?.description || null,
      });
    }

    res.json(await getSettingsMap());
  } catch (err) {
    next(err);
  }
});


// Coupons management
router.get('/coupons', async (_req: Request, res: Response, next) => {
  try {
    const coupons = await Coupon.findAll({ order: [['createdAt', 'DESC']] });
    res.json(coupons);
  } catch (err) {
    next(err);
  }
});

router.post('/coupons', async (req: Request, res: Response, next) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    const discountValue = Number(body.discountValue);
    if (!code || !Number.isFinite(discountValue) || discountValue <= 0) {
      res.status(400).json({ error: 'Valid coupon code and positive discount value are required.' });
      return;
    }
    const created = await Coupon.create({
      code,
      description: typeof body.description === 'string' ? body.description.trim() : null,
      discountType: body.discountType === 'percent' ? 'percent' : 'flat',
      discountValue,
      minOrderAmount: Number(body.minOrderAmount) || 0,
      maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : null,
      usageLimit: body.usageLimit ? Number(body.usageLimit) : null,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/coupons/:id', async (req: Request, res: Response, next) => {
  try {
    const coupon = await Coupon.findByPk(Number(req.params.id));
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    const body = (req.body || {}) as { isActive?: unknown };
    if (body.isActive !== undefined) coupon.isActive = Boolean(body.isActive);
    await coupon.save();
    res.json(coupon);
  } catch (err) {
    next(err);
  }
});

// Service Zones management (quick-delivery pincodes & ETAs)
router.get('/zones', async (_req: Request, res: Response, next) => {
  try {
    const zones = await ServiceZone.findAll({ order: [['city', 'ASC'], ['pincode', 'ASC']] });
    res.json(zones);
  } catch (err) {
    next(err);
  }
});

router.post('/zones', async (req: Request, res: Response, next) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const pincode = typeof body.pincode === 'string' ? body.pincode.trim() : '';
    const areaName = typeof body.areaName === 'string' ? body.areaName.trim() : '';
    const city = typeof body.city === 'string' ? body.city.trim() : '';
    const etaMinutes = Number(body.etaMinutes) || 15;
    if (!/^\d{6}$/.test(pincode) || !areaName || !city) {
      res.status(400).json({ error: 'Valid 6-digit pincode, areaName, and city are required.' });
      return;
    }
    const zone = await ServiceZone.create({ pincode, areaName, city, etaMinutes, isServiceable: true });
    res.status(201).json(zone);
  } catch (err) {
    next(err);
  }
});

router.patch('/zones/:id', async (req: Request, res: Response, next) => {
  try {
    const zone = await ServiceZone.findByPk(Number(req.params.id));
    if (!zone) {
      res.status(404).json({ error: 'Service zone not found.' });
      return;
    }
    const body = (req.body || {}) as { isServiceable?: unknown; etaMinutes?: unknown };
    if (body.isServiceable !== undefined) zone.isServiceable = Boolean(body.isServiceable);
    if (body.etaMinutes !== undefined) zone.etaMinutes = Math.max(5, Number(body.etaMinutes) || 15);
    await zone.save();
    res.json(zone);
  } catch (err) {
    next(err);
  }
});

export default router;
