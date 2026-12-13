import express from 'express';
import { User } from '../models/User.js';
import {
  clearAuthCookie,
  extractTokenFromRequest,
  hashPassword,
  setAuthCookie,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from '../utils/auth.js';

const router = express.Router();

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
  };
}

// POST /api/auth/register — Name, password, confirmPassword
router.post('/register', async (req, res, next) => {
  try {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (rawName.length < 2 || rawName.length > 40) {
      return res
        .status(400)
        .json({ error: 'Name must be between 2 and 40 characters.' });
    }

    if (password.length < 4) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 4 characters.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    const nameLower = rawName.toLowerCase();
    const existing = await User.findOne({ nameLower }).select('_id').lean();
    if (existing) {
      return res.status(409).json({ error: 'That name is already taken.' });
    }

    const user = await User.create({
      name: rawName,
      nameLower,
      passwordHash: hashPassword(password),
    });

    const token = signAuthToken({ sub: user._id.toString(), name: user.name });
    setAuthCookie(res, token);

    res.status(201).json({ user: serializeUser(user) });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'That name is already taken.' });
    }
    next(err);
  }
});

// POST /api/auth/login — Name & password
router.post('/login', async (req, res, next) => {
  try {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawName || !password) {
      return res.status(400).json({ error: 'Enter your name and password.' });
    }

    const user = await User.findOne({ nameLower: rawName.toLowerCase() });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid name or password.' });
    }

    const token = signAuthToken({ sub: user._id.toString(), name: user.name });
    setAuthCookie(res, token);

    res.json({ user: serializeUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

// GET /api/auth/me — Restore session cleanly
router.get('/me', async (req, res, next) => {
  try {
    const token = extractTokenFromRequest(req);
    const payload = verifyAuthToken(token);
    if (!payload?.sub) {
      return res.json({ user: null });
    }

    const user = await User.findById(payload.sub).select('name').lean();
    if (!user) {
      clearAuthCookie(res);
      return res.json({ user: null });
    }

    res.json({ user: { id: user._id.toString(), name: user.name } });
  } catch (err) {
    next(err);
  }
});

export default router;
