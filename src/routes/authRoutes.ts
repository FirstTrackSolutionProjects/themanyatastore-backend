import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import { PartnerProfile, Referral, User, sequelize } from '../models';
import { authenticate, signToken } from '../middleware/auth';
import { generateReferralCode } from '../utils/helpers';
import { serializeUser } from '../utils/serializers';

const router = Router();

// POST /auth/register (also /api/auth/register)
router.post('/register', async (req: Request, res: Response, next) => {
  try {
    const body = (req.body || {}) as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
      phone?: unknown;
      referralCode?: unknown;
      accountType?: unknown;
      businessName?: unknown;
      businessDescription?: unknown;
      address?: unknown;
      gstNumber?: unknown;
    };

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const phone = typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : null;
    const incomingCode =
      typeof body.referralCode === 'string' && body.referralCode.trim()
        ? body.referralCode.trim().toUpperCase()
        : null;
    const isPartner = body.accountType === 'partner';
    const businessName = typeof body.businessName === 'string' ? body.businessName.trim() : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    if (isPartner && businessName.length < 2) {
      res.status(400).json({ error: 'Please enter your business / store name.' });
      return;
    }

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    let referralCode = generateReferralCode(name);
    while (await User.findOne({ where: { referralCode } })) {
      referralCode = generateReferralCode(name);
    }

    let referrer: User | null = null;
    if (incomingCode && !isPartner) {
      referrer = await User.findOne({
        where: { referralCode: { [Op.eq]: incomingCode } },
      });
    }

    const createdUser = await sequelize.transaction(async (t) => {
      const user = await User.create(
        {
          name,
          email,
          passwordHash,
          role: isPartner ? 'partner' : 'customer',
          phone,
          referralCode,
          referredById: referrer ? referrer.id : null,
          rewardPoints: 0,
          isActive: true,
        },
        { transaction: t }
      );

      if (isPartner) {
        await PartnerProfile.create(
          {
            userId: user.id,
            businessName,
            businessDescription:
              typeof body.businessDescription === 'string' ? body.businessDescription.trim() || null : null,
            phone,
            address: typeof body.address === 'string' ? body.address.trim() || null : null,
            gstNumber: typeof body.gstNumber === 'string' ? body.gstNumber.trim() || null : null,
            approvalStatus: 'pending',
          },
          { transaction: t }
        );
      }

      if (referrer) {
        await Referral.create(
          {
            referrerId: referrer.id,
            referredUserId: user.id,
            rewarded: false,
            referrerPoints: 100,
            referredPoints: 50,
          },
          { transaction: t }
        );
      }

      return user;
    });

    const fullUser = await User.findByPk(createdUser.id, {
      include: [{ model: PartnerProfile, as: 'partnerProfile' }],
    });
    const token = signToken(fullUser!);

    res.status(201).json({
      token,
      user: serializeUser(fullUser!),
    });
  } catch (err) {
    next(err);
  }
});

// POST /auth/login (also /api/auth/login)
router.post('/login', async (req: Request, res: Response, next) => {
  try {
    const body = (req.body || {}) as { email?: unknown; password?: unknown };
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await User.findOne({
      where: { email },
      include: [{ model: PartnerProfile, as: 'partnerProfile' }],
    });

    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken(user);
    res.json({
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

// GET /auth/me (also /api/auth/me)
router.get('/me', authenticate, (req: Request, res: Response) => {
  res.json({ user: req.user });
});

export default router;
