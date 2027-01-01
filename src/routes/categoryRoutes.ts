import { Router, type Request, type Response } from 'express';
import { Category } from '../models';
import { slugify } from '../utils/helpers';
import { serializeCategory } from '../utils/serializers';

const router = Router();

// GET /categories and /api/categories
router.get('/', async (req: Request, res: Response, next) => {
  try {
    const includeHidden = req.query.includeHidden === 'true';
    const categories = await Category.findAll({
      where: includeHidden ? undefined : { isVisible: true },
      order: [
        ['sortOrder', 'ASC'],
        ['name', 'ASC'],
      ],
    });
    res.json(categories.map(serializeCategory));
  } catch (err) {
    next(err);
  }
});

// GET /categories/:id and /api/categories/:id
router.get('/:id', async (req: Request, res: Response, next) => {
  try {
    const id = Number(req.params.id);
    const category = await Category.findByPk(id);
    if (!category) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json(serializeCategory(category));
  } catch (err) {
    next(err);
  }
});

// Helper used by admin route as well
export async function createCategoryRecord(name: string, imageUrl?: string | null, isVisible = true) {
  const slug = slugify(name);
  return Category.create({
    name,
    slug,
    imageUrl: imageUrl || null,
    isVisible,
  });
}

export default router;
