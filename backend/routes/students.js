const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');

// Get all students (Admin & Teacher read-only)
router.get('/', verifyToken, authorize(['admin', 'teacher']), async (req, res) => {
  try {
    const pool = req.pool;
    let students;

    if (req.user.role === 'teacher') {
      const [rows] = await pool.query(
        `SELECT DISTINCT s.id, s.user_id, s.enrollment_number, s.date_of_birth, s.phone, s.address, s.semester
         FROM students s
         JOIN class_enrollment ce ON ce.student_id = s.user_id
         JOIN classes c ON ce.class_id = c.id
         WHERE c.teacher_id = ?`,
        [req.user.id]
      );
      students = rows;
    } else {
      const [rows] = await pool.query(
        'SELECT id, user_id, enrollment_number, date_of_birth, phone, address, semester FROM students'
      );
      students = rows;
    }
    
    // Get user details for each student
    const studentsWithUsers = await Promise.all(
      students.map(async (student) => {
        const [users] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [student.user_id]);
        return { ...student, ...users[0] };
      })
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
      'SELECT * FROM students WHERE user_id = ?',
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
    const { user_id, enrollment_number, date_of_birth, phone, address, semester } = req.body;

    await pool.query(
      'INSERT INTO students (user_id, enrollment_number, date_of_birth, phone, address, semester) VALUES (?, ?, ?, ?, ?, ?)',
      [user_id, enrollment_number, date_of_birth, phone, address, semester]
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
    const { phone, address } = req.body;

    // Check authorization
    if (req.user.role === 'student' && req.user.id !== parseInt(studentId)) {
      return res.status(403).json({ message: 'Cannot update other student profiles' });
    }

    await pool.query(
      'UPDATE students SET phone = ?, address = ? WHERE user_id = ?',
      [phone, address, studentId]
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
