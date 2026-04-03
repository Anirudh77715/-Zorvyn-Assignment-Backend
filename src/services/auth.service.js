// ─── Auth Service ───────────────────────────────────────────────────────────
// Business logic for registration and login.

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const AuthService = {
  /**
   * Register a new user.
   * Returns the created user (without password) and a JWT token.
   */
  register({ username, email, password, role }) {
    // Check for duplicates
    if (User.findByUsername(username)) {
      return { error: { status: 409, code: 'CONFLICT', message: 'Username already taken.' } };
    }
    if (User.findByEmail(email)) {
      return { error: { status: 409, code: 'CONFLICT', message: 'Email already registered.' } };
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    const user = User.create({ username, email, password: hashedPassword, role: role || 'viewer' });
    const token = this._generateToken(user);
    const { password: _, ...safeUser } = user;

    return { data: { user: safeUser, token } };
  },

  /**
   * Login with username and password.
   * Returns user (without password) and a JWT token.
   */
  login({ username, password }) {
    const user = User.findByUsername(username);

    if (!user) {
      return { error: { status: 401, code: 'UNAUTHORIZED', message: 'Invalid username or password.' } };
    }

    if (user.status !== 'active') {
      return { error: { status: 403, code: 'FORBIDDEN', message: 'Account is deactivated. Contact an administrator.' } };
    }

    const valid = bcrypt.compareSync(password, user.password);
    if (!valid) {
      return { error: { status: 401, code: 'UNAUTHORIZED', message: 'Invalid username or password.' } };
    }

    const token = this._generateToken(user);
    const { password: _, ...safeUser } = user;

    return { data: { user: safeUser, token } };
  },

  /**
   * Generate a JWT for the given user.
   */
  _generateToken(user) {
    return jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );
  }
};

module.exports = AuthService;
