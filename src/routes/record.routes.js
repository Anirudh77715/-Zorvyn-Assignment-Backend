// ─── Record Routes ──────────────────────────────────────────────────────────
// Financial record CRUD with role-based access.
//
// POST   /api/records       — Create record (admin only)
// GET    /api/records       — List records with filters (analyst, admin)
// GET    /api/records/:id   — Get single record (analyst, admin)
// PUT    /api/records/:id   — Update record (admin only)
// DELETE /api/records/:id   — Soft-delete record (admin only)

const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const RecordService = require('../services/record.service');
const { validateBody } = require('../middleware/validate');

// All record routes require authentication
router.use(authenticate);

// Validation schemas
const createRecordSchema = {
  amount:      { required: true, type: 'number', min: 0.01 },
  type:        { required: true, type: 'string', oneOf: ['income', 'expense'] },
  category:    { required: true, type: 'string', minLength: 1, maxLength: 50 },
  date:        { required: true, type: 'string', pattern: /^\d{4}-\d{2}-\d{2}$/, patternHint: 'must be in YYYY-MM-DD format' },
  description: { type: 'string', maxLength: 500 }
};

const updateRecordSchema = {
  amount:      { type: 'number', min: 0.01 },
  type:        { type: 'string', oneOf: ['income', 'expense'] },
  category:    { type: 'string', minLength: 1, maxLength: 50 },
  date:        { type: 'string', pattern: /^\d{4}-\d{2}-\d{2}$/, patternHint: 'must be in YYYY-MM-DD format' },
  description: { type: 'string', maxLength: 500 }
};

// ── POST / ───────────────────────────────────────────────────────────────────
router.post('/', authorize('admin'), validateBody(createRecordSchema), (req, res) => {
  const data = { ...req.body, user_id: req.user.id };
  const result = RecordService.create(data);
  res.status(201).json({ success: true, data: result.data });
});

// ── GET / ────────────────────────────────────────────────────────────────────
router.get('/', authorize('analyst', 'admin'), (req, res) => {
  const result = RecordService.list(req.query);
  res.json({ success: true, data: result });
});

// ── GET /:id ─────────────────────────────────────────────────────────────────
router.get('/:id', authorize('analyst', 'admin'), (req, res) => {
  const result = RecordService.getById(parseInt(req.params.id));

  if (result.error) {
    return res.status(result.error.status).json({ success: false, error: result.error });
  }

  res.json({ success: true, data: result.data });
});

// ── PUT /:id ─────────────────────────────────────────────────────────────────
router.put('/:id', authorize('admin'), validateBody(updateRecordSchema), (req, res) => {
  const result = RecordService.update(parseInt(req.params.id), req.body);

  if (result.error) {
    return res.status(result.error.status).json({ success: false, error: result.error });
  }

  res.json({ success: true, data: result.data });
});

// ── DELETE /:id ──────────────────────────────────────────────────────────────
router.delete('/:id', authorize('admin'), (req, res) => {
  const result = RecordService.delete(parseInt(req.params.id));

  if (result.error) {
    return res.status(result.error.status).json({ success: false, error: result.error });
  }

  res.json({ success: true, data: result.data });
});

module.exports = router;
