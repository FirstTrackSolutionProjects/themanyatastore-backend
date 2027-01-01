import { Router, type Request, type Response } from 'express';
import { getNextId, readJson, writeJson } from '../utils/store';
import type { Order, OrderItem, OrderItemInput, Product } from '../types';

const router = Router();

// GET /api/orders
router.get('/', (_req: Request, res: Response) => {
  const orders = readJson<Order>('orders.json');
  res.json(orders);
});

// GET /api/orders/:id
router.get('/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const orders = readJson<Order>('orders.json');
  const order = orders.find((o) => Number(o.id) === id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  res.json(order);
});

// POST /api/orders
router.post('/', (req: Request, res: Response) => {
  const { items, customer } = (req.body || {}) as {
    items?: OrderItemInput[];
    customer?: Record<string, unknown>;
  };

  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Order must contain at least one item' });
    return;
  }

  const products = readJson<Product>('products.json');
  let subtotal = 0;
  const orderItems: OrderItem[] = [];

  for (const item of items) {
    const productId = Number(item.productId ?? item.product?.id);
    const quantity = Number(item.quantity);
    const product = products.find((p) => Number(p.id) === productId);

    if (!product) {
      res.status(400).json({ error: `Product with id ${productId} not found` });
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      res.status(400).json({ error: `Invalid quantity for product ${productId}` });
      return;
    }

    const unitPrice = Number(product.price);
    const lineTotal = unitPrice * quantity;
    subtotal += lineTotal;

    orderItems.push({
      productId: product.id,
      name: product.name,
      unitPrice,
      quantity,
      lineTotal,
    });
  }

  const deliveryFee = subtotal >= 499 ? 0 : 40;
  const total = subtotal + deliveryFee;

  const orders = readJson<Order>('orders.json');
  const newOrder: Order = {
    id: getNextId(orders),
    status: 'placed',
    customer: customer && typeof customer === 'object' ? customer : null,
    items: orderItems,
    subtotal,
    deliveryFee,
    total,
    createdAt: new Date().toISOString(),
  };

  orders.push(newOrder);
  writeJson('orders.json', orders);
  res.status(201).json(newOrder);
});

export default router;
