import { Router, type Request, type Response } from 'express';
import { getNextId, readJson, writeJson } from '../utils/store';
import type { Category } from '../types';

const router = Router();

// GET /categories and /api/categories
router.get('/', (_req: Request, res: Response) => {
  const categories = readJson<Category>('categories.json');
  res.json(categories);
});

// GET /categories/:id and /api/categories/:id
router.get('/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const categories = readJson<Category>('categories.json');
  const category = categories.find((c) => Number(c.id) === id);
  if (!category) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }
  res.json(category);
});

// POST /api/categories
router.post('/', (req: Request, res: Response) => {
  const rawName = (req.body as { name?: unknown } | undefined)?.name;
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  if (!name) {
    res.status(400).json({ error: 'Category name is required' });
    return;
  }

  const categories = readJson<Category>('categories.json');
  const existing = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    res.status(409).json({ error: 'Category already exists' });
    return;
  }

  const newCategory: Category = {
    id: getNextId(categories),
    name,
  };
  categories.push(newCategory);
  writeJson('categories.json', categories);
  res.status(201).json(newCategory);
});

export default router;
