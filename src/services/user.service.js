// ─── User Service ───────────────────────────────────────────────────────────
// Business logic for user management (admin operations).

const User = require('../models/User');

const UserService = {
  /**
   * List all users (paginated).
   */
  listUsers({ page, limit }) {
    return User.findAll({ page: parseInt(page) || 1, limit: parseInt(limit) || 20 });
  },

  /**
   * Get a single user by ID.
   */
  getUser(id) {
    const user = User.findById(id);
    if (!user) return { error: { status: 404, code: 'NOT_FOUND', message: 'User not found.' } };

    const { password, ...safeUser } = user;
    return { data: safeUser };
  },

  /**
   * Update a user's role or status.
   */
  updateUser(id, fields) {
    const user = User.findById(id);
    if (!user) return { error: { status: 404, code: 'NOT_FOUND', message: 'User not found.' } };

    const updated = User.update(id, fields);
    const { password, ...safeUser } = updated;
    return { data: safeUser };
  },

  /**
   * Deactivate a user.
   */
  deactivateUser(id) {
    const user = User.findById(id);
    if (!user) return { error: { status: 404, code: 'NOT_FOUND', message: 'User not found.' } };

    const updated = User.deactivate(id);
    const { password, ...safeUser } = updated;
    return { data: safeUser };
  }
};

module.exports = UserService;
