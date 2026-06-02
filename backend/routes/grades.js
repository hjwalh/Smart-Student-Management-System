const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');

// Get all grading scales
router.get('/scales', verifyToken, async (req, res) => {
  try {
    const [scales] = await req.pool.query(
      `SELECT * FROM grading_scales ORDER BY min_marks ASC`
    );

    res.json(scales);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching grading scales', error: error.message });
  }
});

// Create grading scale (admin only)
router.post('/scales', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const { name, min_marks, max_marks, grade, grade_point, description } = req.body;

    if (!name || min_marks === undefined || max_marks === undefined || !grade) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    if (min_marks >= max_marks) {
      return res.status(400).json({ message: 'min_marks must be less than max_marks' });
    }

    const [result] = await req.pool.query(
      `INSERT INTO grading_scales (name, min_marks, max_marks, grade, grade_point, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, min_marks, max_marks, grade, grade_point || null, description || null]
    );

    res.status(201).json({
      message: 'Grading scale created successfully',
      id: result.insertId,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error creating grading scale', error: error.message });
  }
});

// Update grading scale (admin only)
router.put('/scales/:id', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, min_marks, max_marks, grade, grade_point, description } = req.body;

    const [[existing]] = await req.pool.query(
      'SELECT id FROM grading_scales WHERE id = ?',
      [id]
    );

    if (!existing) {
      return res.status(404).json({ message: 'Grading scale not found' });
    }

    await req.pool.query(
      `UPDATE grading_scales 
       SET name = ?, min_marks = ?, max_marks = ?, grade = ?, grade_point = ?, description = ?
       WHERE id = ?`,
      [name, min_marks, max_marks, grade, grade_point || null, description || null, id]
    );

    res.json({ message: 'Grading scale updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating grading scale', error: error.message });
  }
});

// Delete grading scale (admin only)
router.delete('/scales/:id', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const { id } = req.params;

    await req.pool.query('DELETE FROM grading_scales WHERE id = ?', [id]);

    res.json({ message: 'Grading scale deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting grading scale', error: error.message });
  }
});

// Get student grade report for semester
router.get('/student/:studentId/:semester', verifyToken, async (req, res) => {
  try {
    const { studentId, semester } = req.params;

    // Check authorization
    if (req.user.role === 'student' && req.user.id !== parseInt(studentId)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const [grades] = await req.pool.query(
      `SELECT m.*, s.name as subject_name, s.code as subject_code, gs.grade, gs.grade_point
       FROM marks m
       JOIN subjects s ON m.subject_id = s.id
       LEFT JOIN grading_scales gs ON m.grade_id = gs.id
       WHERE m.student_id = ? AND m.semester = ?
       ORDER BY s.name ASC`,
      [studentId, semester]
    );

    // Calculate CGPA
    let totalGradePoints = 0;
    let totalCredits = 0;

    for (const grade of grades) {
      if (grade.grade_point) {
        totalGradePoints += grade.grade_point;
        totalCredits++;
      }
    }

    const cgpa = totalCredits > 0 ? (totalGradePoints / totalCredits).toFixed(2) : 0;

    res.json({
      grades,
      semester: parseInt(semester),
      cgpa,
      totalSubjects: grades.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching grades', error: error.message });
  }
});

// Get class average grades (teacher only)
router.get('/class/:classId/average', verifyToken, async (req, res) => {
  try {
    const { classId } = req.params;

    // Check if teacher is assigned to this class
    const [[classData]] = await req.pool.query(
      'SELECT teacher_id FROM classes WHERE id = ?',
      [classId]
    );

    if (!classData) {
      return res.status(404).json({ message: 'Class not found' });
    }

    if (req.user.role === 'teacher' && classData.teacher_id !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const [[result]] = await req.pool.query(
      `SELECT 
        AVG(m.total_marks) as average_marks,
        MAX(m.total_marks) as highest_marks,
        MIN(m.total_marks) as lowest_marks,
        COUNT(DISTINCT m.student_id) as total_students
       FROM marks m
       WHERE m.class_id = ?`,
      [classId]
    );

    res.json({
      classId: parseInt(classId),
      ...result,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching class average', error: error.message });
  }
});

module.exports = router;
