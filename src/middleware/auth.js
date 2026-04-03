// ─── Authentication Middleware ───────────────────────────────────────────────
// Verifies the JWT token from the Authorization header and attaches user to req.

const jwt = require('jsonwebtoken');
const User = require('../models/User');

function authenticate(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication token is required. Use "Bearer <token>" in the Authorization header.' }
    });
  }

  const token = header.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User no longer exists.' }
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Your account has been deactivated. Contact an administrator.' }
      });
    }

    // Attach user (without password) to request
    const { password, ...safeUser } = user;
    req.user = safeUser;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token.' }
    });
  }
}

module.exports = authenticate;
