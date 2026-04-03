// ─── Validation Helpers ─────────────────────────────────────────────────────
// Lightweight hand-rolled validation — no external library needed.

/**
 * Validate fields against a schema of rules.
 * Returns an array of error messages, or empty array if valid.
 *
 * Schema format:
 * {
 *   fieldName: {
 *     required: true,
 *     type: 'string' | 'number' | 'email',
 *     minLength: 3,
 *     maxLength: 100,
 *     oneOf: ['income', 'expense'],
 *     pattern: /regex/,
 *     patternHint: 'must be YYYY-MM-DD'
 *   }
 * }
 */
function validate(data, schema) {
  const errors = [];

  for (const [field, rules] of Object.entries(schema)) {
    const value = data[field];

    // Required check
    if (rules.required && (value === undefined || value === null || value === '')) {
      errors.push(`${field} is required.`);
      continue; // skip further checks for missing required fields
    }

    // Skip optional fields that are not provided
    if (value === undefined || value === null) continue;

    // Type checks
    if (rules.type === 'string' && typeof value !== 'string') {
      errors.push(`${field} must be a string.`);
      continue;
    }

    if (rules.type === 'number') {
      if (typeof value !== 'number' || isNaN(value)) {
        errors.push(`${field} must be a valid number.`);
        continue;
      }
      if (rules.min !== undefined && value < rules.min) {
        errors.push(`${field} must be at least ${rules.min}.`);
      }
    }

    if (rules.type === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (typeof value !== 'string' || !emailRegex.test(value)) {
        errors.push(`${field} must be a valid email address.`);
        continue;
      }
    }

    // String length checks
    if (typeof value === 'string') {
      if (rules.minLength && value.length < rules.minLength) {
        errors.push(`${field} must be at least ${rules.minLength} characters.`);
      }
      if (rules.maxLength && value.length > rules.maxLength) {
        errors.push(`${field} must be at most ${rules.maxLength} characters.`);
      }
    }

    // Enum check
    if (rules.oneOf && !rules.oneOf.includes(value)) {
      errors.push(`${field} must be one of: ${rules.oneOf.join(', ')}.`);
    }

    // Regex pattern check
    if (rules.pattern && typeof value === 'string' && !rules.pattern.test(value)) {
      errors.push(`${field} ${rules.patternHint || 'has an invalid format'}.`);
    }
  }

  return errors;
}

/**
 * Express middleware factory that validates req.body against a schema.
 */
function validateBody(schema) {
  return (req, res, next) => {
    const errors = validate(req.body, schema);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid input.', details: errors }
      });
    }
    next();
  };
}

module.exports = { validate, validateBody };
