// ─── Dashboard Routes ───────────────────────────────────────────────────────
// Summary/analytics endpoints with tiered role access.
//
// GET /api/dashboard/summary            — Viewer, Analyst, Admin
// GET /api/dashboard/recent-activity    — Viewer, Analyst, Admin
// GET /api/dashboard/category-breakdown — Analyst, Admin
// GET /api/dashboard/trends             — Analyst, Admin

const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const DashboardService = require('../services/dashboard.service');

// All dashboard routes require authentication
router.use(authenticate);

// ── GET /summary ─────────────────────────────────────────────────────────────
// Available to all authenticated roles
router.get('/summary', authorize('viewer', 'analyst', 'admin'), (req, res) => {
  const data = DashboardService.getSummary();
  res.json({ success: true, data });
});

// ── GET /recent-activity ─────────────────────────────────────────────────────
// Available to all authenticated roles
router.get('/recent-activity', authorize('viewer', 'analyst', 'admin'), (req, res) => {
  const data = DashboardService.getRecentActivity(req.query.limit);
  res.json({ success: true, data });
});

// ── GET /category-breakdown ──────────────────────────────────────────────────
// Analyst and Admin only
router.get('/category-breakdown', authorize('analyst', 'admin'), (req, res) => {
  const data = DashboardService.getCategoryBreakdown();
  res.json({ success: true, data });
});

// ── GET /trends ──────────────────────────────────────────────────────────────
// Analyst and Admin only
router.get('/trends', authorize('analyst', 'admin'), (req, res) => {
  const data = DashboardService.getTrends();
  res.json({ success: true, data });
});

module.exports = router;
