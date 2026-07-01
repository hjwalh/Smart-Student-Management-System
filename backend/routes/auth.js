const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { verifyToken, getJwtSecret } = require('../middleware/auth');

// Register
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, role = 'student' } = req.body;
    const pool = req.pool;

    // Only self-registration as student is allowed.
    if (role !== 'student') {
      return res.status(403).json({ message: 'Only student self-registration is permitted' });
    }

    // Check if user exists
    const [existingUser] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    const [columns] = await pool.query('SHOW COLUMNS FROM users');
    const hasPasswordHash = columns.some((column) => column.Field === 'password_hash');
    const passwordColumn = hasPasswordHash ? 'password_hash' : 'password';

    // Insert user
    await pool.query(
      `INSERT INTO users (email, ${passwordColumn}, name, role) VALUES (?, ?, ?, ?)`,
      [email, hashedPassword, name, role]
    );

    res.status(201).json({ message: 'User registered successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const pool = req.pool;

    // Find user
    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = users[0];

    // Check active account (support older schema without is_active)
    const accountActive = user.hasOwnProperty('is_active') ? user.is_active : true;
    if (!accountActive) {
      return res.status(403).json({ message: 'Account is disabled. Contact administrator.' });
    }

    // Check lockout state
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return res.status(403).json({ message: 'Account is locked. Please try again later.' });
    }

    // Verify password
    const storedPassword = user.password_hash || user.password;
    const isPasswordValid = await bcrypt.compare(password, storedPassword);
    if (!isPasswordValid) {
      const [columns] = await pool.query('SHOW COLUMNS FROM users');
      const hasFailedAttempts = columns.some((column) => column.Field === 'failed_login_attempts');
      const hasLockedUntil = columns.some((column) => column.Field === 'locked_until');
      const hasLastLogin = columns.some((column) => column.Field === 'last_login');

      if (hasFailedAttempts || hasLockedUntil) {
        const failedAttempts = (user.failed_login_attempts || 0) + 1;
        const updates = [failedAttempts, null, user.id];
        let sql = 'UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?';

        if (failedAttempts >= 5 && hasLockedUntil) {
          const lockUntil = new Date(Date.now() + 15 * 60 * 1000);
          updates[1] = lockUntil;
        }

        if (!hasFailedAttempts) {
          sql = 'UPDATE users SET locked_until = ? WHERE id = ?';
          updates.splice(0, 1);
        } else if (!hasLockedUntil) {
          sql = 'UPDATE users SET failed_login_attempts = ? WHERE id = ?';
          updates.splice(1, 1);
        }

        await pool.query(sql, updates);
      }
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Reset failed attempts and update last login if supported
    const [columns] = await pool.query('SHOW COLUMNS FROM users');
    const hasFailedAttempts = columns.some((column) => column.Field === 'failed_login_attempts');
    const hasLockedUntil = columns.some((column) => column.Field === 'locked_until');
    const hasLastLogin = columns.some((column) => column.Field === 'last_login');

    if (hasFailedAttempts || hasLockedUntil || hasLastLogin) {
      const parts = [];
      const values = [];

      if (hasFailedAttempts) {
        parts.push('failed_login_attempts = ?');
        values.push(0);
      }
      if (hasLockedUntil) {
        parts.push('locked_until = NULL');
      }
      if (hasLastLogin) {
        parts.push('last_login = CURRENT_TIMESTAMP');
      }

      if (parts.length > 0) {
        await pool.query(`UPDATE users SET ${parts.join(', ')} WHERE id = ?`, [...values, user.id]);
      }
    }

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      getJwtSecret(),
      { expiresIn: '24h' }
    );

    res.json({ token, user: { id: user.id, email: user.email, role: user.role, name: user.name } });
  } catch (error) {
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

// Get current user
router.get('/me', verifyToken, (req, res) => {
  res.json(req.user);
});

module.exports = router;
