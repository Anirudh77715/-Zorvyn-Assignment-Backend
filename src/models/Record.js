// ─── Record Model ───────────────────────────────────────────────────────────
// Data-access layer for the financial records table.

const { db } = require('../config/database');

const Record = {
  /**
   * Create a new financial record.
   */
  create({ user_id, amount, type, category, date, description }) {
    const stmt = db.prepare(`
      INSERT INTO records (user_id, amount, type, category, date, description)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(user_id, amount, type, category, date, description || null);
    return this.findById(result.lastInsertRowid);
  },

  /**
   * Find a record by ID (excludes soft-deleted).
   */
  findById(id) {
    return db.prepare('SELECT * FROM records WHERE id = ? AND deleted_at IS NULL').get(id);
  },

  /**
   * List records with filtering, search, and pagination.
   *
   * Supported filters: type, category, from (date), to (date), search (description)
   */
  findAll({ page = 1, limit = 20, type, category, from, to, search } = {}) {
    let where = 'WHERE deleted_at IS NULL';
    const params = [];

    if (type) {
      where += ' AND type = ?';
      params.push(type);
    }
    if (category) {
      where += ' AND category = ?';
      params.push(category);
    }
    if (from) {
      where += ' AND date >= ?';
      params.push(from);
    }
    if (to) {
      where += ' AND date <= ?';
      params.push(to);
    }
    if (search) {
      where += ' AND (description LIKE ? OR category LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const offset = (page - 1) * limit;

    const records = db.prepare(
      `SELECT * FROM records ${where} ORDER BY date DESC, created_at DESC LIMIT ? OFFSET ?`
    ).all(...params, limit, offset);

    const total = db.prepare(
      `SELECT COUNT(*) as count FROM records ${where}`
    ).all(...params)[0].count;

    return { records, total, page, limit, totalPages: Math.ceil(total / limit) };
  },

  /**
   * Update a record.
   */
  update(id, fields) {
    const allowed = ['amount', 'type', 'category', 'date', 'description'];
    const updates = [];
    const values = [];

    for (const key of allowed) {
      if (fields[key] !== undefined) {
        updates.push(`${key} = ?`);
        values.push(fields[key]);
      }
    }

    if (updates.length === 0) return this.findById(id);

    updates.push("updated_at = datetime('now')");
    values.push(id);

    db.prepare(`UPDATE records SET ${updates.join(', ')} WHERE id = ? AND deleted_at IS NULL`).run(...values);
    return this.findById(id);
  },

  /**
   * Soft-delete a record.
   */
  softDelete(id) {
    db.prepare("UPDATE records SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = ? AND deleted_at IS NULL").run(id);
  },

  // ─── Aggregation queries for dashboard ────────────────────────────────────

  /**
   * Get summary totals: total income, total expenses, net balance.
   */
  getSummary() {
    const row = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses
      FROM records
      WHERE deleted_at IS NULL
    `).get();

    return {
      total_income: row.total_income,
      total_expenses: row.total_expenses,
      net_balance: row.total_income - row.total_expenses
    };
  },

  /**
   * Get category-wise breakdown of totals.
   */
  getCategoryBreakdown() {
    return db.prepare(`
      SELECT
        category,
        type,
        COUNT(*)    AS count,
        SUM(amount) AS total
      FROM records
      WHERE deleted_at IS NULL
      GROUP BY category, type
      ORDER BY total DESC
    `).all();
  },

  /**
   * Get monthly trends for the last 12 months.
   */
  getMonthlyTrends() {
    return db.prepare(`
      SELECT
        strftime('%Y-%m', date) AS month,
        COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expenses
      FROM records
      WHERE deleted_at IS NULL
        AND date >= date('now', '-12 months')
      GROUP BY month
      ORDER BY month ASC
    `).all();
  },

  /**
   * Get the N most recent records.
   */
  getRecentActivity(limit = 10) {
    return db.prepare(`
      SELECT * FROM records
      WHERE deleted_at IS NULL
      ORDER BY date DESC, created_at DESC
      LIMIT ?
    `).all(limit);
  }
};

module.exports = Record;
