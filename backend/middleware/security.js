/**
 * Security middleware for SSMS backend
 * Includes rate limiting, input validation, security headers, and audit logging
 */

const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('./auth');

// Rate limiting for login attempts (prevents brute force)
const loginLimiter = rateLimit({
  windowMs: (parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MINUTES, 10) || 15) * 60 * 1000, // 15 minutes by default
  max: process.env.NODE_ENV === 'production'
    ? parseInt(process.env.LOGIN_RATE_LIMIT_MAX, 10) || 5
    : parseInt(process.env.LOGIN_RATE_LIMIT_MAX, 10) || 100,
  message: 'Too many login attempts, please try again later.',
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: () => process.env.NODE_ENV !== 'production',
});

const getUserFromRequest = (req) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.split(' ')[1];
  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
};

// General API rate limiter (prevents DoS)
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // Limit each IP to 100 requests per minute
  message: 'Too many requests from this IP, please try again later',
  skip: (req) => {
    const user = getUserFromRequest(req);
    return user?.role === 'admin';
  },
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

// Audit logging middleware (persists authenticated write actions when audit_logs exists)
const auditLog = (req, res, next) => {
  res.on('finish', () => {
    if (!req.user) return; // only log authenticated actions for now
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return;
    if (!req.pool) return;

    const logData = {
      userId: req.user.id,
      action: `${req.method} ${req.path}`,
      tableName: req.path.split('/').pop(),
      statusCode: res.statusCode,
      timestamp: new Date().toISOString(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    };

    req.pool.query(
      `INSERT INTO audit_logs (user_id, action, table_name, record_id, ip_address, user_agent)
       VALUES (?, ?, ?, NULL, ?, ?)`,
      [logData.userId, logData.action, logData.tableName, logData.ipAddress, logData.userAgent]
    ).catch((error) => {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('Audit log skipped:', error.code || error.message);
      }
    });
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
};
