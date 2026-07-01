const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');

// Get all teachers (Admin & Student read-only)
router.get('/', verifyToken, async (req, res) => {
  try {
    const pool = req.pool;
    const [teachers] = await pool.query(
      `SELECT
         u.id AS user_id,
         u.name,
         u.email,
         u.is_active,
         t.id,
         t.employee_id,
         t.department_id,
         t.qualification,
         t.specialization,
         COALESCE(t.experience_years, 0) AS experience_years,
         COALESCE(t.office_hours, NULL) AS office_hours,
         COALESCE(t.is_active, u.is_active) AS teacher_is_active,
         d.name AS department_name
       FROM users u
       LEFT JOIN teachers t ON t.user_id = u.id
       LEFT JOIN departments d ON t.department_id = d.id
       WHERE u.role = 'teacher'`
    );
    
    res.json(teachers);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch teachers', error: error.message });
  }
});

// Get teacher by ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const pool = req.pool;
    const teacherId = req.params.id;

    // Check authorization for own profile
    if (req.user.role === 'teacher' && req.user.id !== parseInt(teacherId)) {
      return res.status(403).json({ message: 'Cannot access other teacher profiles' });
    }

    const [teachers] = await pool.query(
      `SELECT
         u.id AS user_id,
         u.name,
         u.email,
         u.is_active,
         t.id,
         t.employee_id,
         t.department_id,
         t.qualification,
         t.specialization,
         COALESCE(t.experience_years, 0) AS experience_years,
         COALESCE(t.office_hours, NULL) AS office_hours,
         COALESCE(t.is_active, u.is_active) AS teacher_is_active,
         d.name AS department_name
       FROM users u
       LEFT JOIN teachers t ON t.user_id = u.id
       LEFT JOIN departments d ON t.department_id = d.id
       WHERE u.id = ? AND u.role = 'teacher'`,
      [teacherId]
    );

    if (teachers.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    res.json(teachers[0]);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch teacher', error: error.message });
  }
});

// Create teacher (Admin only)
router.post('/', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const pool = req.pool;
    const { user_id, employee_id, department_id, qualification, specialization, experience_years } = req.body;

    await pool.query(
      'INSERT INTO teachers (user_id, employee_id, department_id, qualification, specialization, experience_years, is_active) VALUES (?, ?, ?, ?, ?, ?, TRUE)',
      [user_id, employee_id, department_id, qualification, specialization, experience_years || 0]
    );

    res.status(201).json({ message: 'Teacher created successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create teacher', error: error.message });
  }
});

// Update teacher (Own profile or Admin)
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const pool = req.pool;
    const teacherId = req.params.id;
    const { department_id, qualification, specialization, experience_years } = req.body;

    // Check authorization
    if (req.user.role === 'teacher' && req.user.id !== parseInt(teacherId)) {
      return res.status(403).json({ message: 'Cannot update other teacher profiles' });
    }

    await pool.query(
      'UPDATE teachers SET department_id = ?, qualification = ?, specialization = ?, experience_years = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
      [department_id, qualification, specialization, experience_years || 0, teacherId]
    );

    res.json({ message: 'Teacher updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update teacher', error: error.message });
  }
});

// Delete teacher (Admin only)
router.delete('/:id', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const pool = req.pool;
    const teacherId = req.params.id;

    await pool.query('DELETE FROM teachers WHERE user_id = ?', [teacherId]);
    await pool.query('DELETE FROM users WHERE id = ?', [teacherId]);

    res.json({ message: 'Teacher deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete teacher', error: error.message });
  }
});

module.exports = router;
