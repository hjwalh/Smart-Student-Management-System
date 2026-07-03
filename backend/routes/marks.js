const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');

// Grade scale (can be configured per institution)
const GRADE_SCALE = [
  { minScore: 90, maxScore: 100, grade: 'A+', points: 4.0 },
  { minScore: 85, maxScore: 89, grade: 'A', points: 3.9 },
  { minScore: 80, maxScore: 84, grade: 'A-', points: 3.7 },
  { minScore: 75, maxScore: 79, grade: 'B+', points: 3.3 },
  { minScore: 70, maxScore: 74, grade: 'B', points: 3.0 },
  { minScore: 65, maxScore: 69, grade: 'B-', points: 2.7 },
  { minScore: 60, maxScore: 64, grade: 'C+', points: 2.3 },
  { minScore: 55, maxScore: 59, grade: 'C', points: 2.0 },
  { minScore: 50, maxScore: 54, grade: 'C-', points: 1.7 },
  { minScore: 40, maxScore: 49, grade: 'D', points: 1.0 },
  { minScore: 0, maxScore: 39, grade: 'F', points: 0.0 }
];

function calculateGrade(score) {
  for (let scale of GRADE_SCALE) {
    if (score >= scale.minScore && score <= scale.maxScore) {
      return { grade: scale.grade, points: scale.points };
    }
  }
  return { grade: 'F', points: 0.0 };
}

// Get all marks (Admin and Teacher)
router.get('/', verifyToken, authorize(['admin', 'teacher']), async (req, res) => {
  try {
    const pool = req.pool;
    const [cols] = await pool.query('SHOW COLUMNS FROM subjects');
    const colNames = (cols || []).map((c) => c.Field);
    const useImproved = colNames.includes('subject_name') && colNames.includes('subject_code');
    const subjectNameCol = useImproved ? 's.subject_name' : 's.name';

    let query = `
      SELECT m.*, ${subjectNameCol} as subject_name, s.credits
      FROM marks m
      JOIN subjects s ON m.subject_id = s.id
    `;
    const params = [];

    if (req.user.role === 'teacher') {
      query += ' JOIN classes c ON m.class_id = c.id WHERE c.teacher_id = ?';
      params.push(req.user.id);
    }

    const [marks] = await pool.query(query, params);
    res.json(marks.map(mark => ({ ...mark, gradeInfo: calculateGrade(mark.total_marks) })));
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch marks', error: error.message });
  }
});

// Get student's marks
router.get('/student/:student_id', verifyToken, async (req, res) => {
  try {
    const pool = req.pool;
    const studentId = req.params.student_id;

    // Authorization check
    if (req.user.role === 'student' && req.user.id !== parseInt(studentId)) {
      return res.status(403).json({ message: 'Cannot access other student marks' });
    }

    if (req.user.role === 'teacher') {
      const [allowed] = await pool.query(
        `SELECT 1 FROM marks m
         JOIN classes c ON m.class_id = c.id
         WHERE m.student_id = ? AND c.teacher_id = ?
         LIMIT 1`,
        [studentId, req.user.id]
      );
      if (allowed.length === 0) {
        return res.status(403).json({ message: 'Cannot access marks for students outside your classes' });
      }
    }

    const [cols] = await pool.query('SHOW COLUMNS FROM subjects');
    const colNames = (cols || []).map((c) => c.Field);
    const useImproved = colNames.includes('subject_name') && colNames.includes('subject_code');
    const subjectNameCol = useImproved ? 's.subject_name' : 's.name';

    const [marks] = await pool.query(
      `SELECT m.*, ${subjectNameCol} as subject_name, s.credits 
       FROM marks m 
       JOIN subjects s ON m.subject_id = s.id 
       WHERE m.student_id = ? 
       ORDER BY m.semester DESC`,
      [studentId]
    );

    // Calculate GPA
    let totalCredits = 0;
    let totalPoints = 0;

    marks.forEach(mark => {
      const gradeInfo = calculateGrade(mark.total_marks);
      totalPoints += gradeInfo.points * mark.credits;
      totalCredits += mark.credits;
    });

    const gpa = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : 0;

    res.json({
      marks: marks.map(mark => ({
        ...mark,
        gradeInfo: calculateGrade(mark.total_marks)
      })),
      gpa
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch marks', error: error.message });
  }
});

// Get class marks (Teacher can view their class)
router.get('/class/:class_id', verifyToken, authorize(['teacher', 'admin']), async (req, res) => {
  try {
    const pool = req.pool;
    if (req.user.role === 'teacher') {
      const [classRows] = await pool.query('SELECT teacher_id FROM classes WHERE id = ?', [req.params.class_id]);
      if (classRows.length === 0) {
        return res.status(404).json({ message: 'Class not found' });
      }
      if (classRows[0].teacher_id !== req.user.id) {
        return res.status(403).json({ message: 'Cannot access marks for classes you do not teach' });
      }
    }

    const [cols] = await pool.query('SHOW COLUMNS FROM subjects');
    const colNames = (cols || []).map((c) => c.Field);
    const useImproved = colNames.includes('subject_name') && colNames.includes('subject_code');
    const subjectNameCol = useImproved ? 's.subject_name' : 's.name';
    
    const [marks] = await pool.query(
      `SELECT m.*, ${subjectNameCol} as subject_name
       FROM marks m 
       JOIN subjects s ON m.subject_id = s.id 
       WHERE m.class_id = ?`,
      [req.params.class_id]
    );
    
    res.json(marks.map(mark => ({
      ...mark,
      gradeInfo: calculateGrade(mark.total_marks)
    })));
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch marks', error: error.message });
  }
});

// Add marks (Teacher only)
router.post('/', verifyToken, authorize(['teacher']), async (req, res) => {
  try {
    const pool = req.pool;
    const { student_id, subject_id, class_id, semester, internal_marks, external_marks } = req.body;

    const [classRows] = await pool.query('SELECT teacher_id FROM classes WHERE id = ?', [class_id]);
    if (classRows.length === 0 || classRows[0].teacher_id !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to add marks for this class' });
    }

    // total_marks is a generated column in the database (internal*0.4 + external*0.6);
    // compute the same value here only for the response payload.
    const total_marks = (internal_marks * 0.4) + (external_marks * 0.6);

    await pool.query(
      `INSERT INTO marks (student_id, subject_id, class_id, semester, internal_marks, external_marks) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [student_id, subject_id, class_id, semester, internal_marks, external_marks]
    );

    const gradeInfo = calculateGrade(total_marks);
    res.status(201).json({ 
      message: 'Marks recorded successfully',
      gradeInfo
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to record marks', error: error.message });
  }
});

// Update marks (Teacher only)
router.put('/:id', verifyToken, authorize(['teacher']), async (req, res) => {
  try {
    const pool = req.pool;
    const { internal_marks, external_marks } = req.body;

    const [markRows] = await pool.query('SELECT class_id FROM marks WHERE id = ?', [req.params.id]);
    if (markRows.length === 0) {
      return res.status(404).json({ message: 'Marks record not found' });
    }

    const [classRows] = await pool.query('SELECT teacher_id FROM classes WHERE id = ?', [markRows[0].class_id]);
    if (classRows.length === 0 || classRows[0].teacher_id !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to update marks for this class' });
    }

    // total_marks is a generated column; do not write to it directly.
    const total_marks = (internal_marks * 0.4) + (external_marks * 0.6);

    await pool.query(
      'UPDATE marks SET internal_marks = ?, external_marks = ? WHERE id = ?',
      [internal_marks, external_marks, req.params.id]
    );

    const gradeInfo = calculateGrade(total_marks);
    res.json({ 
      message: 'Marks updated successfully',
      gradeInfo
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update marks', error: error.message });
  }
});

module.exports = router;
