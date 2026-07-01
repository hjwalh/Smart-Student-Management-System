const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');

// Get all students (Admin & Teacher read-only)
router.get('/', verifyToken, authorize(['admin', 'teacher']), async (req, res) => {
  try {
    const pool = req.pool;
    const baseQuery = `
      SELECT
        u.id AS user_id,
        u.name,
        u.email,
        u.is_active,
        s.id,
        s.enrollment_number,
        NULL AS course,
        COALESCE(s.current_semester, 1) AS semester,
        NULL AS phone,
        s.address,
        s.date_of_birth,
        COALESCE(s.batch_year, 2024) AS batch_year,
        s.department_id,
        s.cgpa
      FROM users u
      LEFT JOIN students s ON s.user_id = u.id
      WHERE u.role = 'student'
    `;

    const teacherFilter = req.user.role === 'teacher'
      ? `AND s.user_id IN (SELECT ce.student_id FROM class_enrollment ce JOIN classes c ON ce.class_id = c.id WHERE c.teacher_id = ?)`
      : '';

    const [studentsWithUsers] = await pool.query(
      `${baseQuery}${teacherFilter}`,
      req.user.role === 'teacher' ? [req.user.id] : []
    );

    res.json(studentsWithUsers);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch students', error: error.message });
  }
});

// Get student by ID (Own profile or Admin/Teacher)
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const pool = req.pool;
    const studentId = req.params.id;

    // Check authorization
    if (req.user.role === 'student' && req.user.id !== parseInt(studentId)) {
      return res.status(403).json({ message: 'Cannot access other student profiles' });
    }

    const [students] = await pool.query(
      `SELECT
         u.id AS user_id,
         u.name,
         u.email,
         u.is_active,
         s.id,
         s.enrollment_number,
         NULL AS course,
         COALESCE(s.current_semester, 1) AS semester,
         NULL AS phone,
         s.address,
         s.date_of_birth,
         COALESCE(s.batch_year, 2024) AS batch_year,
         s.department_id,
         s.cgpa
       FROM users u
       LEFT JOIN students s ON s.user_id = u.id
       WHERE u.id = ? AND u.role = 'student'`,
      [studentId]
    );

    if (students.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const student = students[0];
    const [users] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [student.user_id]);

    res.json({ ...student, ...users[0] });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch student', error: error.message });
  }
});

// Create student (Admin only)
router.post('/', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const pool = req.pool;
    const { user_id, enrollment_number, date_of_birth, address, semester } = req.body;

    await pool.query(
      'INSERT INTO students (user_id, enrollment_number, date_of_birth, address, current_semester) VALUES (?, ?, ?, ?, ?)',
      [user_id, enrollment_number, date_of_birth, address, semester || 1]
    );

    res.status(201).json({ message: 'Student created successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create student', error: error.message });
  }
});

// Update student (Own profile or Admin)
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const pool = req.pool;
    const studentId = req.params.id;
    const { address } = req.body;

    // Check authorization
    if (req.user.role === 'student' && req.user.id !== parseInt(studentId)) {
      return res.status(403).json({ message: 'Cannot update other student profiles' });
    }

    if (req.user.role === 'teacher') {
      return res.status(403).json({ message: 'Teachers cannot update student profile details through this endpoint' });
    }

    await pool.query(
      'UPDATE students SET address = ? WHERE user_id = ?',
      [address, studentId]
    );

    res.json({ message: 'Student updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update student', error: error.message });
  }
});

// Delete student (Admin only)
router.delete('/:id', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const pool = req.pool;
    const studentId = req.params.id;

    await pool.query('DELETE FROM students WHERE user_id = ?', [studentId]);
    await pool.query('DELETE FROM users WHERE id = ?', [studentId]);

    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete student', error: error.message });
  }
});

module.exports = router;
