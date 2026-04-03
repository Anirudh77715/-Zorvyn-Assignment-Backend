// ─── Dashboard Service ──────────────────────────────────────────────────────
// Aggregation logic for summary endpoints.

const Record = require('../models/Record');

const DashboardService = {
  /**
   * Overall summary: total income, total expenses, net balance.
   */
  getSummary() {
    return Record.getSummary();
  },

  /**
   * Category-wise breakdown of income and expenses.
   */
  getCategoryBreakdown() {
    return Record.getCategoryBreakdown();
  },

  /**
   * Monthly income/expense trends (last 12 months).
   */
  getTrends() {
    return Record.getMonthlyTrends();
  },

  /**
   * Most recent N financial records.
   */
  getRecentActivity(limit) {
    return Record.getRecentActivity(parseInt(limit) || 10);
  }
};

module.exports = DashboardService;
