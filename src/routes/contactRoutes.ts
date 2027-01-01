import { Router, type Request, type Response } from 'express';
import { ContactMessage } from '../models';

const router = Router();

// POST /api/contact (public contact form)
router.post('/', async (req: Request, res: Response, next) => {
  try {
    const body = (req.body || {}) as { name?: unknown; email?: unknown; message?: unknown };
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || message.length < 5) {
      res.status(400).json({ error: 'Please provide a valid name, email, and message.' });
      return;
    }

    const saved = await ContactMessage.create({ name, email, message });
    res.status(201).json({
      message: 'Thanks for reaching out. We will get back to you shortly.',
      id: saved.id,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
