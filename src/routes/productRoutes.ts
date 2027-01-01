import { Router, type Request, type Response } from 'express';
import { Op } from 'sequelize';
import { Category, PartnerProfile, Product, ProductReview, User } from '../models';
import { serializeProduct } from '../utils/serializers';

const router = Router();

// GET /api/products (public catalog)
router.get('/', async (req: Request, res: Response, next) => {
  try {
    const where: Record<string, unknown> = { isActive: true };

    const categoryParam = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    if (categoryParam && categoryParam.toLowerCase() !== 'all' && /^\d+$/.test(categoryParam)) {
      where.categoryId = Number(categoryParam);
    }

    const rawSearch =
      typeof req.query.q === 'string'
        ? req.query.q
        : typeof req.query.search === 'string'
          ? req.query.search
          : '';
    const search = rawSearch.trim();
    if (search) {
      where[Op.or as unknown as string] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    if (req.query.featured === 'true') {
      where.isFeatured = true;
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
        { model: ProductReview, as: 'reviews', attributes: ['rating'] },
      ],
      order: [
        ['isFeatured', 'DESC'],
        ['id', 'ASC'],
      ],
    });

    res.json(products.map(serializeProduct));
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:id
router.get('/:id', async (req: Request, res: Response, next) => {
  try {
    const id = Number(req.params.id);
    const product = await Product.findByPk(id, {
      include: [
        { model: Category, as: 'category' },
        {
          model: User,
          as: 'partner',
          attributes: ['id', 'name', 'email'],
          include: [{ model: PartnerProfile, as: 'partnerProfile', attributes: ['businessName', 'approvalStatus'] }],
        },
        { model: ProductReview, as: 'reviews', attributes: ['rating'] },
      ],
    });

    if (!product || !product.isActive) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json(serializeProduct(product));
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:id/reviews
router.get('/:id/reviews', async (req: Request, res: Response, next) => {
  try {
    const productId = Number(req.params.id);
    const reviews = await ProductReview.findAll({
      where: { productId },
      order: [['createdAt', 'DESC']],
    });
    res.json(
      reviews.map((r) => ({
        id: String(r.id),
        author: r.author,
        rating: r.rating,
        comment: r.comment,
        date: new Date(r.createdAt).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      }))
    );
  } catch (err) {
    next(err);
  }
});

// POST /api/products/:id/reviews
router.post('/:id/reviews', async (req: Request, res: Response, next) => {
  try {
    const productId = Number(req.params.id);
    const product = await Product.findByPk(productId);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const body = (req.body || {}) as { author?: unknown; rating?: unknown; comment?: unknown };
    const author = typeof body.author === 'string' ? body.author.trim() : '';
    const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';

    if (author.length < 2 || comment.length < 3) {
      res.status(400).json({ error: 'Please provide your name and a short review comment.' });
      return;
    }

    const created = await ProductReview.create({
      productId,
      author,
      rating,
      comment,
    });

    res.status(201).json({
      id: String(created.id),
      author: created.author,
      rating: created.rating,
      comment: created.comment,
      date: new Date(created.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
