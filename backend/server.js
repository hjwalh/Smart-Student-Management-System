const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mysql = require('mysql2/promise');

// Security middleware
const {
  loginLimiter,
  apiLimiter,
  validateInput,
  auditLog,
  corsHeaders,
  securityErrorHandler,
  helmet,
} = require('./middleware/security');

dotenv.config();

const app = express();

// Security middleware
app.use(helmet()); // Adds security headers
app.use(corsHeaders);
app.use(apiLimiter); // General rate limiting

// Standard middleware
app.use(cors());
app.use(express.json());
app.use(validateInput); // Input validation

// MySQL Connection Pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ssms',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Make pool accessible to route handlers
app.use((req, res, next) => {
  req.pool = pool;
  next();
});
app.use(auditLog); // Audit logging

// Routes
app.use('/api/auth', loginLimiter, require('./routes/auth'));
app.use('/api/students', require('./routes/students'));
app.use('/api/teachers', require('./routes/teachers'));
app.use('/api/subjects', require('./routes/subjects'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/marks', require('./routes/marks'));
app.use('/api/reports', require('./routes/reports'));

// NEW ROUTES
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/pdf', require('./routes/pdf-reports'));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint not found' });
});

// Error handling
app.use(securityErrorHandler);
app.use((err, req, res, next) => {
  if (process.env.NODE_ENV !== 'production') {
    console.error(err.stack);
  }
  res.status(500).json({
    message: 'Internal server error',
    ...(process.env.NODE_ENV !== 'production' ? { error: err.message } : {}),
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`SSMS Backend running on port ${PORT}`);
});

module.exports = app;
