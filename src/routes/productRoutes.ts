import { Router, type Request, type Response } from 'express';
import { BASE_URL } from '../config';
import { getNextId, readJson, writeJson } from '../utils/store';
import type { Category, Product } from '../types';

const router = Router();

interface ProductPayload {
  name?: unknown;
  price?: unknown;
  regularPrice?: unknown;
  salePrice?: unknown;
  description?: unknown;
  imageUrl?: unknown;
  categoryId?: unknown;
}

function resolveImageUrl(imageUrl?: string | null): string | null {
  if (!imageUrl) return null;
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  return `${BASE_URL}${imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`}`;
}

function hydrateProduct(product: Product, categories: Category[]): Product {
  const category =
    categories.find((c) => Number(c.id) === Number(product.categoryId)) ||
    product.category ||
    null;

  return {
    id: Number(product.id),
    name: product.name,
    price: Number(product.price),
    regularPrice:
      product.regularPrice !== undefined && product.regularPrice !== null
        ? Number(product.regularPrice)
        : null,
    salePrice:
      product.salePrice !== undefined && product.salePrice !== null
        ? Number(product.salePrice)
        : null,
    description: product.description || '',
    imageUrl: resolveImageUrl(product.imageUrl),
    categoryId: category ? Number(category.id) : null,
    category: category ? { id: Number(category.id), name: category.name } : null,
  };
}

// GET /api/products (supports ?category=, ?q=, ?search=, ?featured=)
router.get('/', (req: Request, res: Response) => {
  const categories = readJson<Category>('categories.json');
  let products = readJson<Product>('products.json').map((p) => hydrateProduct(p, categories));

  const categoryParam = typeof req.query.category === 'string' ? req.query.category : '';
  if (categoryParam && categoryParam.toLowerCase() !== 'all') {
    products = products.filter(
      (p) =>
        String(p.categoryId) === categoryParam ||
        (p.category && p.category.name.toLowerCase() === categoryParam.toLowerCase())
    );
  }

  const rawSearch =
    typeof req.query.q === 'string'
      ? req.query.q
      : typeof req.query.search === 'string'
        ? req.query.search
        : '';
  const searchParam = rawSearch.trim().toLowerCase();
  if (searchParam) {
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(searchParam) ||
        Boolean(p.description && p.description.toLowerCase().includes(searchParam)) ||
        Boolean(p.category && p.category.name.toLowerCase().includes(searchParam))
    );
  }

  if (req.query.featured === 'true') {
    products = products.slice(0, 8);
  }

  res.json(products);
});

// GET /api/products/:id
router.get('/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const categories = readJson<Category>('categories.json');
  const rawProducts = readJson<Product>('products.json');
  const product = rawProducts.find((p) => Number(p.id) === id);

  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  res.json(hydrateProduct(product, categories));
});

// POST /api/products
router.post('/', (req: Request, res: Response) => {
  const body = (req.body || {}) as ProductPayload;

  if (typeof body.name !== 'string' || !body.name.trim()) {
    res.status(400).json({ error: 'Product name is required' });
    return;
  }

  const numericPrice = Number(body.price);
  if (body.price === undefined || Number.isNaN(numericPrice) || numericPrice < 0) {
    res.status(400).json({ error: 'Valid non-negative price is required' });
    return;
  }

  const categories = readJson<Category>('categories.json');
  const rawProducts = readJson<Product>('products.json');
  const resolvedCategory =
    body.categoryId !== undefined && body.categoryId !== null
      ? categories.find((c) => Number(c.id) === Number(body.categoryId)) || null
      : null;

  const newProduct: Product = {
    id: getNextId(rawProducts),
    name: body.name.trim(),
    price: numericPrice,
    regularPrice:
      body.regularPrice !== undefined && body.regularPrice !== null
        ? Number(body.regularPrice)
        : numericPrice,
    salePrice:
      body.salePrice !== undefined && body.salePrice !== null ? Number(body.salePrice) : null,
    description: typeof body.description === 'string' ? body.description.trim() : '',
    imageUrl: typeof body.imageUrl === 'string' && body.imageUrl.trim() ? body.imageUrl.trim() : null,
    categoryId: resolvedCategory ? resolvedCategory.id : null,
    category: resolvedCategory,
  };

  rawProducts.push(newProduct);
  writeJson('products.json', rawProducts);
  res.status(201).json(hydrateProduct(newProduct, categories));
});

// PUT /api/products/:id
router.put('/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const categories = readJson<Category>('categories.json');
  const rawProducts = readJson<Product>('products.json');
  const index = rawProducts.findIndex((p) => Number(p.id) === id);

  if (index === -1) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const existing = rawProducts[index];
  const body = (req.body || {}) as ProductPayload;

  if (body.price !== undefined && (Number.isNaN(Number(body.price)) || Number(body.price) < 0)) {
    res.status(400).json({ error: 'Price must be a non-negative number' });
    return;
  }

  let updatedCategoryId = existing.categoryId ?? null;
  let updatedCategory = existing.category ?? null;
  if (body.categoryId !== undefined) {
    const matched =
      body.categoryId === null
        ? null
        : categories.find((c) => Number(c.id) === Number(body.categoryId)) || null;
    updatedCategoryId = matched ? matched.id : null;
    updatedCategory = matched;
  }

  const updated: Product = {
    ...existing,
    name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name,
    price: body.price !== undefined ? Number(body.price) : existing.price,
    regularPrice:
      body.regularPrice !== undefined
        ? body.regularPrice === null
          ? null
          : Number(body.regularPrice)
        : existing.regularPrice,
    salePrice:
      body.salePrice !== undefined
        ? body.salePrice === null
          ? null
          : Number(body.salePrice)
        : existing.salePrice,
    description: typeof body.description === 'string' ? body.description.trim() : existing.description,
    imageUrl:
      body.imageUrl !== undefined
        ? body.imageUrl === null
          ? null
          : String(body.imageUrl).trim()
        : existing.imageUrl,
    categoryId: updatedCategoryId,
    category: updatedCategory,
  };

  rawProducts[index] = updated;
  writeJson('products.json', rawProducts);
  res.json(hydrateProduct(updated, categories));
});

// DELETE /api/products/:id
router.delete('/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const rawProducts = readJson<Product>('products.json');
  const index = rawProducts.findIndex((p) => Number(p.id) === id);

  if (index === -1) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const [deleted] = rawProducts.splice(index, 1);
  writeJson('products.json', rawProducts);
  res.json({ message: 'Product deleted', id: deleted.id });
});

export default router;
