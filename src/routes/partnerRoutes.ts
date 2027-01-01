import { Router, type Request, type Response } from 'express';
import { Category, Order, OrderItem, PartnerProfile, PartnerTicket, Product, User } from '../models';
import { authenticate, authorize } from '../middleware/auth';
import { slugify } from '../utils/helpers';
import { serializeProduct } from '../utils/serializers';
import type { TicketCategory, TicketPriority } from '../types';

const router = Router();

router.use(authenticate, authorize('partner', 'super_admin'));

// GET /api/partner/dashboard
router.get('/dashboard', async (req: Request, res: Response, next) => {
  try {
    const partnerId = req.user!.id;

    const [profile, products, orderItems, tickets] = await Promise.all([
      PartnerProfile.findOne({ where: { userId: partnerId } }),
      Product.findAll({
        where: { partnerId },
        include: [{ model: Category, as: 'category' }],
        order: [['updatedAt', 'DESC']],
      }),
      OrderItem.findAll({
        where: { partnerId },
        include: [
          {
            model: Order,
            as: 'order',
            attributes: ['id', 'orderNumber', 'status', 'createdAt'],
            include: [{ model: User, as: 'customer', attributes: ['id', 'name'] }],
          },
        ],
        order: [['createdAt', 'DESC']],
      }),
      PartnerTicket.findAll({
        where: { partnerId },
        order: [['createdAt', 'DESC']],
      }),
    ]);

    const activeSales = orderItems.filter((item) => item.order && item.order.status !== 'cancelled');
    const totalRevenue = activeSales.reduce((sum, item) => sum + Number(item.lineTotal), 0);
    const totalUnitsSold = activeSales.reduce((sum, item) => sum + item.quantity, 0);
    const lowStockCount = products.filter((p) => p.stock <= 10).length;

    res.json({
      profile,
      stats: {
        totalProducts: products.length,
        activeProducts: products.filter((p) => p.isActive).length,
        lowStockCount,
        totalOrders: new Set(activeSales.map((i) => i.orderId)).size,
        totalUnitsSold,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        openTickets: tickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length,
      },
      products: products.map(serializeProduct),
      recentSales: orderItems.slice(0, 50).map((item) => ({
        id: item.id,
        orderId: item.orderId,
        orderNumber: item.order?.orderNumber,
        orderStatus: item.order?.status,
        customerName: item.order?.customer?.name || 'Customer',
        productName: item.productName,
        unit: item.unit,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        lineTotal: Number(item.lineTotal),
        createdAt: item.createdAt,
      })),
      tickets,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/partner/products
router.get('/products', async (req: Request, res: Response, next) => {
  try {
    const products = await Product.findAll({
      where: { partnerId: req.user!.id },
      include: [{ model: Category, as: 'category' }],
      order: [['updatedAt', 'DESC']],
    });
    res.json(products.map(serializeProduct));
  } catch (err) {
    next(err);
  }
});

// POST /api/partner/products
router.post('/products', async (req: Request, res: Response, next) => {
  try {
    const partnerId = req.user!.id;
    const profile = await PartnerProfile.findOne({ where: { userId: partnerId } });
    if (req.user!.role === 'partner' && profile?.approvalStatus !== 'approved') {
      res.status(403).json({
        error: `Your partner account is currently "${profile?.approvalStatus || 'pending'}". Product listing is enabled once approved by the owner.`,
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const price = Number(body.price);
    const stock = body.stock !== undefined ? Number(body.stock) : 0;

    if (name.length < 2) {
      res.status(400).json({ error: 'Product name is required.' });
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      res.status(400).json({ error: 'Valid non-negative price is required.' });
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      res.status(400).json({ error: 'Stock quantity must be a non-negative integer.' });
      return;
    }

    const slug = `${slugify(name)}-${Date.now().toString(36)}`;
    const product = await Product.create({
      partnerId,
      categoryId: body.categoryId ? Number(body.categoryId) : null,
      name,
      slug,
      unit: typeof body.unit === 'string' && body.unit.trim() ? body.unit.trim() : null,
      price,
      regularPrice:
        body.regularPrice !== undefined && body.regularPrice !== null && body.regularPrice !== ''
          ? Number(body.regularPrice)
          : null,
      salePrice:
        body.salePrice !== undefined && body.salePrice !== null && body.salePrice !== ''
          ? Number(body.salePrice)
          : null,
      stock,
      description: typeof body.description === 'string' ? body.description.trim() : '',
      imageUrl: typeof body.imageUrl === 'string' && body.imageUrl.trim() ? body.imageUrl.trim() : null,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      isFeatured: false,
    });

    const full = await Product.findByPk(product.id, { include: [{ model: Category, as: 'category' }] });
    res.status(201).json(serializeProduct(full!));
  } catch (err) {
    next(err);
  }
});

// PUT /api/partner/products/:id
router.put('/products/:id', async (req: Request, res: Response, next) => {
  try {
    const id = Number(req.params.id);
    const product = await Product.findByPk(id);
    if (!product || (req.user!.role !== 'super_admin' && product.partnerId !== req.user!.id)) {
      res.status(404).json({ error: 'Product not found in your catalog.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.name === 'string' && body.name.trim()) product.name = body.name.trim();
    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0) {
        res.status(400).json({ error: 'Price must be non-negative.' });
        return;
      }
      product.price = price;
    }
    if (body.regularPrice !== undefined) {
      product.regularPrice = body.regularPrice === null || body.regularPrice === '' ? null : Number(body.regularPrice);
    }
    if (body.salePrice !== undefined) {
      product.salePrice = body.salePrice === null || body.salePrice === '' ? null : Number(body.salePrice);
    }
    if (body.stock !== undefined) {
      const stock = Number(body.stock);
      if (!Number.isInteger(stock) || stock < 0) {
        res.status(400).json({ error: 'Stock must be a non-negative integer.' });
        return;
      }
      product.stock = stock;
    }
    if (body.unit !== undefined) {
      product.unit = typeof body.unit === 'string' && body.unit.trim() ? body.unit.trim() : null;
    }
    if (body.categoryId !== undefined) {
      product.categoryId = body.categoryId === null || body.categoryId === '' ? null : Number(body.categoryId);
    }
    if (typeof body.description === 'string') product.description = body.description.trim();
    if (body.imageUrl !== undefined) {
      product.imageUrl = typeof body.imageUrl === 'string' && body.imageUrl.trim() ? body.imageUrl.trim() : null;
    }
    if (body.isActive !== undefined) product.isActive = Boolean(body.isActive);

    await product.save();
    const full = await Product.findByPk(product.id, { include: [{ model: Category, as: 'category' }] });
    res.json(serializeProduct(full!));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/partner/products/:id
router.delete('/products/:id', async (req: Request, res: Response, next) => {
  try {
    const id = Number(req.params.id);
    const product = await Product.findByPk(id);
    if (!product || (req.user!.role !== 'super_admin' && product.partnerId !== req.user!.id)) {
      res.status(404).json({ error: 'Product not found in your catalog.' });
      return;
    }

    // Soft-delete if referenced by past orders
    const orderItemCount = await OrderItem.count({ where: { productId: product.id } });
    if (orderItemCount > 0) {
      product.isActive = false;
      await product.save();
      res.json({ message: 'Product archived because it exists in past orders.', archived: true, id: product.id });
      return;
    }

    await product.destroy();
    res.json({ message: 'Product deleted.', id });
  } catch (err) {
    next(err);
  }
});

// POST /api/partner/tickets (report a problem to super admin)
router.post('/tickets', async (req: Request, res: Response, next) => {
  try {
    const body = (req.body || {}) as {
      subject?: unknown;
      category?: unknown;
      priority?: unknown;
      description?: unknown;
    };
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const category: TicketCategory = ['product', 'payout', 'order', 'technical', 'other'].includes(
      String(body.category)
    )
      ? (body.category as TicketCategory)
      : 'other';
    const priority: TicketPriority = ['low', 'medium', 'high'].includes(String(body.priority))
      ? (body.priority as TicketPriority)
      : 'medium';

    if (subject.length < 3 || description.length < 5) {
      res.status(400).json({ error: 'Please provide both a subject and a detailed description.' });
      return;
    }

    const ticket = await PartnerTicket.create({
      partnerId: req.user!.id,
      subject,
      category,
      priority,
      description,
      status: 'open',
    });

    res.status(201).json(ticket);
  } catch (err) {
    next(err);
  }
});

// GET /api/partner/tickets
router.get('/tickets', async (req: Request, res: Response, next) => {
  try {
    const tickets = await PartnerTicket.findAll({
      where: { partnerId: req.user!.id },
      order: [['createdAt', 'DESC']],
    });
    res.json(tickets);
  } catch (err) {
    next(err);
  }
});

export default router;
