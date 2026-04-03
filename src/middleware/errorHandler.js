// ─── Global Error Handler ───────────────────────────────────────────────────
// Catches all unhandled errors and returns a consistent JSON response.

function errorHandler(err, req, res, _next) {
  console.error('Unhandled error:', err);

  // SQLite constraint errors
  if (err.message && err.message.includes('UNIQUE constraint failed')) {
    const field = err.message.split('.').pop() || 'field';
    return res.status(409).json({
      success: false,
      error: { code: 'CONFLICT', message: `A record with that ${field} already exists.` }
    });
  }

  // SQLite CHECK constraint errors
  if (err.message && err.message.includes('CHECK constraint failed')) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'One or more fields have invalid values.' }
    });
  }

  const status = err.status || 500;
  res.status(status).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: status === 500 ? 'An unexpected error occurred.' : err.message
    }
  });
}

module.exports = errorHandler;
