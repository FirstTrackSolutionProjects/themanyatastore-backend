import { Router, type Request, type Response } from 'express';
import { getNextId, readJson, writeJson } from '../utils/store';
import type { ContactMessage } from '../types';

const router = Router();

// GET /api/contact
router.get('/', (_req: Request, res: Response) => {
  const messages = readJson<ContactMessage>('contacts.json');
  res.json(messages);
});

// POST /api/contact
router.post('/', (req: Request, res: Response) => {
  const body = (req.body || {}) as { name?: unknown; email?: unknown; message?: unknown };
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!name || !email || !message) {
    res.status(400).json({ error: 'name, email, and message are required' });
    return;
  }

  const messages = readJson<ContactMessage>('contacts.json');
  const newMessage: ContactMessage = {
    id: getNextId(messages),
    name,
    email,
    message,
    createdAt: new Date().toISOString(),
  };

  messages.push(newMessage);
  writeJson('contacts.json', messages);
  res.status(201).json({
    message: 'Message received successfully',
    data: newMessage,
  });
});

export default router;
