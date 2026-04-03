// ─── User Routes ────────────────────────────────────────────────────────────
// All routes require authentication + admin role.
//
// GET    /api/users        — List all users (paginated)
// GET    /api/users/:id    — Get user by ID
// PUT    /api/users/:id    — Update user (role, status)
// DELETE /api/users/:id    — Deactivate user

const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const UserService = require('../services/user.service');
const { validateBody } = require('../middleware/validate');

// All user management routes require admin access
router.use(authenticate, authorize('admin'));

// Validation schema for update
const updateUserSchema = {
  role:   { type: 'string', oneOf: ['viewer', 'analyst', 'admin'] },
  status: { type: 'string', oneOf: ['active', 'inactive'] }
};

// ── GET / ────────────────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  const result = UserService.listUsers(req.query);
  res.json({ success: true, data: result });
});

// ── GET /:id ─────────────────────────────────────────────────────────────────
router.get('/:id', (req, res) => {
  const result = UserService.getUser(parseInt(req.params.id));

  if (result.error) {
    return res.status(result.error.status).json({ success: false, error: result.error });
  }

  res.json({ success: true, data: result.data });
});

// ── PUT /:id ─────────────────────────────────────────────────────────────────
router.put('/:id', validateBody(updateUserSchema), (req, res) => {
  const result = UserService.updateUser(parseInt(req.params.id), req.body);

  if (result.error) {
    return res.status(result.error.status).json({ success: false, error: result.error });
  }

  res.json({ success: true, data: result.data });
});

// ── DELETE /:id ──────────────────────────────────────────────────────────────
router.delete('/:id', (req, res) => {
  const result = UserService.deactivateUser(parseInt(req.params.id));

  if (result.error) {
    return res.status(result.error.status).json({ success: false, error: result.error });
  }

  res.json({ success: true, data: result.data, message: 'User deactivated successfully.' });
});

module.exports = router;
