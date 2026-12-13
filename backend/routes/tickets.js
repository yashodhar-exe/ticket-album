import express from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { requireAuth } from '../middleware/requireAuth.js';
import { Ticket } from '../models/Ticket.js';

const router = express.Router();
router.use(requireAuth);

const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/webp', 'image/jpeg']);
const MAX_FILE_SIZE = 12 * 1024 * 1024; // 12MB per ticket within MongoDB 16MB document cap

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 20,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Only PNG (or WebP/JPEG) ticket images are supported.');
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

const serializeTicket = (doc) => ({
  _id: doc._id,
  originalName: doc.originalName,
  mimeType: doc.mimeType,
  size: doc.size,
  month: doc.month,
  year: doc.year,
  order: doc.order,
  createdAt: doc.createdAt,
  imageUrl: `/api/tickets/${doc._id}/image`,
});

// GET /api/tickets — returns metadata in exact upload order for current user
router.get('/', async (req, res, next) => {
  try {
    const tickets = await Ticket.find({ userId: req.user.id }, '-imageData')
      .sort({ order: 1, createdAt: 1 })
      .lean();

    res.json({
      tickets: tickets.map(serializeTicket),
      total: tickets.length,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/tickets/:id/image — streams raw binary image from MongoDB Atlas
router.get('/:id/image', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid ticket ID' });
    }

    const ticket = await Ticket.findOne(
      { _id: id, userId: req.user.id },
      'imageData mimeType originalName'
    ).lean();
    if (!ticket || !ticket.imageData) {
      return res.status(404).json({ error: 'Ticket image not found' });
    }

    const buffer = Buffer.isBuffer(ticket.imageData)
      ? ticket.imageData
      : Buffer.from(ticket.imageData.buffer);

    res.set({
      'Content-Type': ticket.mimeType || 'image/png',
      'Content-Length': buffer.length,
      'Cache-Control': 'private, max-age=31536000, immutable',
    });

    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

// POST /api/tickets — upload one or more ticket PNGs in order
router.post('/', upload.any(), async (req, res, next) => {
  try {
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ error: 'Please select at least one ticket PNG to upload.' });
    }

    const now = new Date();
    const rawMonth = Number.parseInt(req.body.month, 10);
    const rawYear = Number.parseInt(req.body.year, 10);

    const month = Number.isInteger(rawMonth) && rawMonth >= 1 && rawMonth <= 12
      ? rawMonth
      : now.getMonth() + 1;
    const year = Number.isInteger(rawYear) && rawYear >= 1900 && rawYear <= 2100
      ? rawYear
      : now.getFullYear();

    // Preserve exact upload sequence even for multi-file batches
    const lastTicket = await Ticket.findOne({ userId: req.user.id }, 'order')
      .sort({ order: -1 })
      .lean();
    const baseOrder = lastTicket ? lastTicket.order : 0;

    const docsToInsert = files.map((file, index) => ({
      userId: req.user.id,
      originalName: file.originalname || `ticket-${index + 1}.png`,
      mimeType: file.mimetype || 'image/png',
      size: file.size,
      imageData: file.buffer,
      month,
      year,
      order: baseOrder + index + 1,
    }));

    const inserted = await Ticket.insertMany(docsToInsert);

    res.status(201).json({
      tickets: inserted.map(serializeTicket),
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/tickets/:id — remove a ticket from the album
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid ticket ID' });
    }

    const deleted = await Ticket.findOneAndDelete({
      _id: id,
      userId: req.user.id,
    })
      .select('_id')
      .lean();
    if (!deleted) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    res.json({ deletedId: deleted._id });
  } catch (err) {
    next(err);
  }
});

export default router;
