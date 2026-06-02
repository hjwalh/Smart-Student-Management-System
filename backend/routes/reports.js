const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');

// Generate student report card
router.get('/student-report/:student_id', verifyToken, async (req, res) => {
  try {
    const pool = req.pool;
    const studentId = req.params.student_id;

    // Authorization check
    if (req.user.role === 'student' && req.user.id !== parseInt(studentId)) {
      return res.status(403).json({ message: 'Cannot access other student reports' });
    }

    // Get student info
    const [students] = await pool.query(
      'SELECT s.*, u.name, u.email FROM students s JOIN users u ON s.user_id = u.id WHERE s.user_id = ?',
      [studentId]
    );

    if (students.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const student = students[0];

    // Get marks
    const [cols] = await pool.query('SHOW COLUMNS FROM subjects');
    const colNames = (cols || []).map((c) => c.Field);
    const useImproved = colNames.includes('subject_name') && colNames.includes('subject_code');
    const subjectNameCol = useImproved ? 's.subject_name' : 's.name';
    const subjectCodeCol = useImproved ? 's.subject_code' : 's.code';
    
    const [marks] = await pool.query(
      `SELECT m.*, ${subjectNameCol} AS subject_name, s.credits, ${subjectCodeCol} AS subject_code 
       FROM marks m 
       JOIN subjects s ON m.subject_id = s.id 
       WHERE m.student_id = ?`,
      [studentId]
    );

    // Get attendance
    const [attendance] = await pool.query(
      'SELECT * FROM attendance WHERE student_id = ?',
      [studentId]
    );

    // Calculate statistics
    const totalAttendance = attendance.length;
    const presentDays = attendance.filter(a => a.status === 'Present').length;
    const attendancePercentage = totalAttendance > 0 ? ((presentDays / totalAttendance) * 100).toFixed(2) : 0;

    let totalCredits = 0;
    let totalPoints = 0;
    marks.forEach(mark => {
      const totalMarks = Number(mark.total_marks) || 0;
      const credits = Number(mark.credits) || 0;
      const gradeScale = [
        { minScore: 90, points: 4.0 },
        { minScore: 85, points: 3.9 },
        { minScore: 80, points: 3.7 },
        { minScore: 75, points: 3.3 },
        { minScore: 70, points: 3.0 },
        { minScore: 65, points: 2.7 },
        { minScore: 60, points: 2.3 },
        { minScore: 55, points: 2.0 },
        { minScore: 50, points: 1.7 },
        { minScore: 40, points: 1.0 },
        { minScore: 0, points: 0.0 }
      ];
      const points = gradeScale.find(g => totalMarks >= g.minScore).points;
      totalPoints += points * credits;
      totalCredits += credits;
    });

    const gpa = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : 0;

    res.json({
      student,
      academic_performance: {
        gpa,
        total_credits: totalCredits,
        marks_count: marks.length,
        average_score: marks.length > 0 ? (marks.reduce((sum, m) => sum + (Number(m.total_marks) || 0), 0) / marks.length).toFixed(2) : 0
      },
      attendance: {
        total_days: totalAttendance,
        present_days: presentDays,
        attendance_percentage: attendancePercentage
      },
      marks,
      generated_date: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate student report', error: error.message });
  }
});

// Generate class report (Teacher)
router.get('/class-report/:class_id', verifyToken, authorize(['teacher', 'admin']), async (req, res) => {
  try {
    const pool = req.pool;
    const classId = req.params.class_id;

    const [cols] = await pool.query('SHOW COLUMNS FROM subjects');
    const colNames = (cols || []).map((c) => c.Field);
    const useImproved = colNames.includes('subject_name') && colNames.includes('subject_code');
    const subjectNameCol = useImproved ? 's.subject_name' : 's.name';
    const subjectCodeCol = useImproved ? 's.subject_code' : 's.code';
    
    const [marks] = await pool.query(
      `SELECT m.*, ${subjectNameCol} as subject_name, ${subjectCodeCol} as subject_code, u.name as student_name
       FROM marks m 
       JOIN subjects s ON m.subject_id = s.id 
       JOIN users u ON m.student_id = u.id
       WHERE m.class_id = ?`,
      [classId]
    );

    if (marks.length === 0) {
      return res.status(404).json({ message: 'No marks found for this class' });
    }

    // Calculate statistics
    const scores = marks.map(m => Number(m.total_marks) || 0);
    const avgScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    const highestScore = Math.max(...scores);
    const lowestScore = Math.min(...scores);
    const passingCount = scores.filter(score => score >= 40).length;
    const passingPercentage = ((passingCount / scores.length) * 100).toFixed(2);
    const totalStudents = new Set(marks.map(m => m.student_id)).size;

    res.json({
      class_id: classId,
      total_students: totalStudents,
      statistics: {
        average_score: avgScore.toFixed(2),
        highest_score: highestScore,
        lowest_score: lowestScore,
        passing_percentage: passingPercentage,
        failing_students: marks.length - passingCount
      },
      marks,
      generated_date: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate class report', error: error.message });
  }
});

// Generate institution report (Admin only)
router.get('/institution-report', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const pool = req.pool;

    // Total counts
    const [studentCount] = await pool.query('SELECT COUNT(*) as count FROM students WHERE is_active = TRUE');
    const [teacherCount] = await pool.query('SELECT COUNT(*) as count FROM teachers WHERE is_active = TRUE');
    const [subjectCount] = await pool.query('SELECT COUNT(*) as count FROM subjects WHERE is_active = TRUE');

    // Average GPA calculation
    const [marksData] = await pool.query(
      `SELECT m.student_id, m.total_marks, s.credits
       FROM marks m 
       JOIN subjects s ON m.subject_id = s.id`
    );

    const gpaBySemester = {};
    marksData.forEach(mark => {
      if (!gpaBySemester[mark.student_id]) {
        gpaBySemester[mark.student_id] = { totalPoints: 0, totalCredits: 0 };
      }
      const gradeScale = [
        { minScore: 90, points: 4.0 },
        { minScore: 80, points: 3.5 },
        { minScore: 70, points: 3.0 },
        { minScore: 60, points: 2.5 },
        { minScore: 50, points: 2.0 },
        { minScore: 0, points: 0.0 }
      ];
      const points = gradeScale.find(g => mark.total_marks >= g.minScore).points;
      gpaBySemester[mark.student_id].totalPoints += points * mark.credits;
      gpaBySemester[mark.student_id].totalCredits += mark.credits;
    });

    const institutionGPA = Object.values(gpaBySemester).length > 0
      ? (Object.values(gpaBySemester).reduce((sum, g) => sum + (g.totalCredits > 0 ? g.totalPoints / g.totalCredits : 0), 0) / Object.values(gpaBySemester).length).toFixed(2)
      : 0;

    res.json({
      institution_statistics: {
        total_students: studentCount[0].count,
        total_teachers: teacherCount[0].count,
        total_subjects: subjectCount[0].count,
        average_gpa: institutionGPA
      },
      generated_date: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate institution report', error: error.message });
  }
});

module.exports = router;
