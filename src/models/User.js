// ─── User Model ─────────────────────────────────────────────────────────────
// Data-access layer for the users table.

const { db } = require('../config/database');

const User = {
  /**
   * Create a new user.
   */
  create({ username, email, password, role = 'viewer' }) {
    const stmt = db.prepare(`
      INSERT INTO users (username, email, password, role)
      VALUES (?, ?, ?, ?)
    `);
    const result = stmt.run(username, email, password, role);
    return this.findById(result.lastInsertRowid);
  },

  /**
   * Find user by ID.
   */
  findById(id) {
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  },

  /**
   * Find user by username.
   */
  findByUsername(username) {
    return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  },

  /**
   * Find user by email.
   */
  findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  /**
   * Get all users with pagination.
   */
  findAll({ page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;
    const users = db.prepare('SELECT id, username, email, role, status, created_at, updated_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?').all(limit, offset);
    const total = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    return { users, total, page, limit, totalPages: Math.ceil(total / limit) };
  },

  /**
   * Update user fields.
   */
  update(id, fields) {
    const allowed = ['username', 'email', 'role', 'status', 'password'];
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

    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  },

  /**
   * Deactivate a user (soft status change).
   */
  deactivate(id) {
    return this.update(id, { status: 'inactive' });
  }
};

module.exports = User;
