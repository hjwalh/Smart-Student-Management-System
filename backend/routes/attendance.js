const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');

// Get all attendance records (Teacher & Admin)
router.get('/', verifyToken, authorize(['admin', 'teacher']), async (req, res) => {
  try {
    const pool = req.pool;
    const { class_id, student_id, date_from, date_to } = req.query;

    let query = 'SELECT * FROM attendance WHERE 1=1';
    const params = [];

    if (class_id) {
      query += ' AND class_id = ?';
      params.push(class_id);
    }
    if (student_id) {
      query += ' AND student_id = ?';
      params.push(student_id);
    }
    if (date_from) {
      query += ' AND attendance_date >= ?';
      params.push(date_from);
    }
    if (date_to) {
      query += ' AND attendance_date <= ?';
      params.push(date_to);
    }

    if (req.user.role === 'teacher') {
      query += ' AND class_id IN (SELECT id FROM classes WHERE teacher_id = ?)';
      params.push(req.user.id);
    }

    const [attendance] = await pool.query(query, params);
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch attendance', error: error.message });
  }
});

// Get student's own attendance
router.get('/student/:student_id', verifyToken, async (req, res) => {
  try {
    const pool = req.pool;
    const studentId = req.params.student_id;

    // Check authorization
    if (req.user.role === 'student' && req.user.id !== parseInt(studentId)) {
      return res.status(403).json({ message: 'Cannot access other student attendance' });
    }

    if (req.user.role === 'teacher') {
      const [allowed] = await pool.query(
        `SELECT 1 FROM class_enrollment ce
         JOIN classes c ON ce.class_id = c.id
         WHERE ce.student_id = ? AND c.teacher_id = ?
         LIMIT 1`,
        [studentId, req.user.id]
      );
      if (allowed.length === 0) {
        return res.status(403).json({ message: 'Cannot access attendance for students outside your classes' });
      }
    }

    const [attendance] = await pool.query(
      'SELECT * FROM attendance WHERE student_id = ? ORDER BY attendance_date DESC',
      [studentId]
    );

    // Calculate attendance percentage
    const total = attendance.length;
    const present = attendance.filter(a => a.status === 'Present').length;
    const percentage = total > 0 ? (present / total) * 100 : 0;

    res.json({
      records: attendance,
      summary: {
        total,
        present,
        absent: attendance.filter(a => a.status === 'Absent').length,
        late: attendance.filter(a => a.status === 'Late').length,
        excused: attendance.filter(a => a.status === 'Excused').length,
        percentage: percentage.toFixed(2)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch attendance', error: error.message });
  }
});

// Record attendance (Teacher only)
router.post('/', verifyToken, authorize(['teacher']), async (req, res) => {
  try {
    const pool = req.pool;
    const { student_id, class_id, attendance_date, status } = req.body;

    if (!['Present', 'Absent', 'Late', 'Excused'].includes(status)) {
      return res.status(400).json({ message: 'Invalid attendance status' });
    }

    const [classRows] = await pool.query('SELECT teacher_id FROM classes WHERE id = ?', [class_id]);
    if (classRows.length === 0 || classRows[0].teacher_id !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to record attendance for this class' });
    }

    await pool.query(
      'INSERT INTO attendance (student_id, class_id, attendance_date, status) VALUES (?, ?, ?, ?)',
      [student_id, class_id, attendance_date, status]
    );

    res.status(201).json({ message: 'Attendance recorded successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to record attendance', error: error.message });
  }
});

// Update attendance (Teacher only)
router.put('/:id', verifyToken, authorize(['teacher']), async (req, res) => {
  try {
    const pool = req.pool;
    const { status } = req.body;

    if (!['Present', 'Absent', 'Late', 'Excused'].includes(status)) {
      return res.status(400).json({ message: 'Invalid attendance status' });
    }

    const [attendanceRows] = await pool.query('SELECT class_id FROM attendance WHERE id = ?', [req.params.id]);
    if (attendanceRows.length === 0) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }

    const [classRows] = await pool.query('SELECT teacher_id FROM classes WHERE id = ?', [attendanceRows[0].class_id]);
    if (classRows.length === 0 || classRows[0].teacher_id !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to update attendance for this class' });
    }

    await pool.query(
      'UPDATE attendance SET status = ? WHERE id = ?',
      [status, req.params.id]
    );

    res.json({ message: 'Attendance updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update attendance', error: error.message });
  }
});

module.exports = router;
