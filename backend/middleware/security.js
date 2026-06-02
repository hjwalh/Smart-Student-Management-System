/**
 * Security middleware for SSMS backend
 * Includes rate limiting, input validation, security headers, and audit logging
 */

const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const helmet = require('helmet');

// Rate limiting for login attempts (prevents brute force)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 login requests per windowMs
  message: 'Too many login attempts, please try again later',
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// General API rate limiter (prevents DoS)
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // Limit each IP to 100 requests per minute
  message: 'Too many requests from this IP, please try again later',
  skip: (req) => req.user && req.user.role === 'admin', // Don't apply to admins
});

// Improved input validation helper
// Purpose: perform lightweight validation (types, lengths) and avoid
// naive SQL-injection string-blocking which can break valid input
// (e.g. names with apostrophes). SQL injection protection must be
// enforced at the DB layer by using parameterized queries.
const validateInput = (req, res, next) => {
  const maxStringLength = 2000;

  const isSafeString = (s) => {
    if (typeof s !== 'string') return true;
    // reject control characters except common whitespace
    if (/\p{Cc}/u.test(s)) return false;
    if (s.length > maxStringLength) return false;
    return true;
  };

  const traverse = (obj) => {
    if (obj == null) return true;
    if (typeof obj === 'string') return isSafeString(obj);
    if (typeof obj === 'number' || typeof obj === 'boolean') return true;
    if (Array.isArray(obj)) return obj.every(traverse);
    if (typeof obj === 'object') {
      return Object.keys(obj).every((k) => traverse(obj[k]));
    }
    return false;
  };

  if (!traverse(req.body)) return res.status(400).json({ message: 'Invalid input detected' });
  if (!traverse(req.query)) return res.status(400).json({ message: 'Invalid query parameter' });
  if (!traverse(req.params)) return res.status(400).json({ message: 'Invalid route parameter' });

  next();
};

// Audit logging middleware (logs after response finishes)
const auditLog = (req, res, next) => {
  res.on('finish', () => {
    if (!req.user) return; // only log authenticated actions for now

    const logData = {
      userId: req.user.id,
      action: `${req.method} ${req.path}`,
      tableName: req.path.split('/').pop(),
      statusCode: res.statusCode,
      timestamp: new Date().toISOString(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    };

    // TODO: persist to an audit table. For now write to console.
    console.log('AUDIT LOG:', logData);
  });

  next();
};

// CORS / security headers
const corsHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');

  // Only set HSTS when request is secure (avoid issues during local http)
  const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  if (isSecure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  // Keep a permissive CSP by default; tighten per-app where needed
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline'");
  next();
};

// Error handler for security issues
const securityErrorHandler = (err, req, res, next) => {
  if (err.status === 429) {
    return res.status(429).json({ message: 'Too many requests. Please try again later.' });
  }

  if (err.message && err.message.includes('injection')) {
    return res.status(400).json({ message: 'Invalid input detected' });
  }

  next(err);
};

module.exports = {
  loginLimiter,
  apiLimiter,
  validateInput,
  auditLog,
  corsHeaders,
  securityErrorHandler,
  helmet,
  mongoSanitize,
};
