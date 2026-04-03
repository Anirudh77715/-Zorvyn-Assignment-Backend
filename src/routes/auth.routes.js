// ─── Auth Routes ────────────────────────────────────────────────────────────
// POST /api/auth/register  — Register a new user
// POST /api/auth/login     — Login and receive JWT

const express = require('express');
const router = express.Router();
const AuthService = require('../services/auth.service');
const { validateBody } = require('../middleware/validate');

// Validation schemas
const registerSchema = {
  username: { required: true, type: 'string', minLength: 3, maxLength: 30 },
  email:    { required: true, type: 'email' },
  password: { required: true, type: 'string', minLength: 6, maxLength: 128 }
};

const loginSchema = {
  username: { required: true, type: 'string' },
  password: { required: true, type: 'string' }
};

// ── POST /register ──────────────────────────────────────────────────────────
router.post('/register', validateBody(registerSchema), (req, res) => {
  const { username, email, password } = req.body;
  const result = AuthService.register({ username, email, password });

  if (result.error) {
    return res.status(result.error.status).json({ success: false, error: result.error });
  }

  res.status(201).json({ success: true, data: result.data });
});

// ── POST /login ─────────────────────────────────────────────────────────────
router.post('/login', validateBody(loginSchema), (req, res) => {
  const { username, password } = req.body;
  const result = AuthService.login({ username, password });

  if (result.error) {
    return res.status(result.error.status).json({ success: false, error: result.error });
  }

  res.json({ success: true, data: result.data });
});

module.exports = router;
