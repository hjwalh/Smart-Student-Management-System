const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');

// Analytics root endpoint
router.get('/', (req, res) => {
  res.json({
    message: 'Analytics API root',
    endpoints: [
      '/dashboard/stats',
      '/attendance/trends',
      '/class/:classId/performance',
      '/student/:studentId/performance',
      '/department/:departmentId/stats',
    ],
  });
});

// Get dashboard statistics (admin only)
router.get('/dashboard/stats', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    // Total users by role
    const [[userStats]] = await req.pool.query(
      `SELECT 
        SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) as total_students,
        SUM(CASE WHEN role = 'teacher' THEN 1 ELSE 0 END) as total_teachers,
        SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as total_admins,
        COUNT(*) as total_users
       FROM users WHERE is_active = TRUE`
    );

    // Active classes
    const [[classStats]] = await req.pool.query(
      `SELECT COUNT(*) as total_classes FROM classes WHERE is_active = TRUE`
    );

    // Subjects
    const [[subjectStats]] = await req.pool.query(
      `SELECT COUNT(*) as total_subjects FROM subjects WHERE is_active = TRUE`
    );

    // Average attendance this month
    const [[attendanceStats]] = await req.pool.query(
      `SELECT 
        COUNT(*) as total_records,
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present_count,
        SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) as absent_count,
        ROUND(SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) as attendance_percentage
       FROM attendance 
       WHERE DATE(attendance_date) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`
    );

    res.json({
      users: userStats,
      classes: classStats,
      subjects: subjectStats,
      attendance: attendanceStats,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching dashboard stats', error: error.message });
  }
});

// Get attendance trends (last N days)
router.get('/attendance/trends', verifyToken, async (req, res) => {
  try {
    const { days = 30, classId } = req.query;

    let query = `
      SELECT 
        DATE(attendance_date) as date,
        COUNT(*) as total_records,
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present,
        SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) as absent,
        SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) as late,
        SUM(CASE WHEN status = 'Excused' THEN 1 ELSE 0 END) as excused
      FROM attendance 
      WHERE DATE(attendance_date) >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
    `;

    const params = [Number.isFinite(parseInt(days)) ? parseInt(days) : 30];

    if (classId) {
      query += ` AND class_id = ?`;
      params.push(parseInt(classId));
    }

    query += ` GROUP BY DATE(attendance_date) ORDER BY date DESC`;

    const [trends] = await req.pool.query(query, params);

    res.json({ trends, period_days: parseInt(days) });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching attendance trends', error: error.message });
  }
});

// Get class performance analytics
router.get('/class/:classId/performance', verifyToken, async (req, res) => {
  try {
    const { classId } = req.params;

    // Check authorization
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

    // Marks distribution
    const [marksDistribution] = await req.pool.query(
      `SELECT 
        SUM(CASE WHEN total_marks >= 80 THEN 1 ELSE 0 END) as excellent,
        SUM(CASE WHEN total_marks >= 60 AND total_marks < 80 THEN 1 ELSE 0 END) as good,
        SUM(CASE WHEN total_marks >= 40 AND total_marks < 60 THEN 1 ELSE 0 END) as average,
        SUM(CASE WHEN total_marks < 40 THEN 1 ELSE 0 END) as poor,
        COUNT(*) as total_records
       FROM marks WHERE class_id = ?`,
      [classId]
    );

    // Subject-wise average
    const [subjectAnalytics] = await req.pool.query(
      `SELECT 
        s.subject_name,
        s.subject_code,
        AVG(m.total_marks) as average_marks,
        MAX(m.total_marks) as highest_marks,
        MIN(m.total_marks) as lowest_marks,
        COUNT(DISTINCT m.student_id) as student_count
       FROM marks m
       JOIN subjects s ON m.subject_id = s.id
       WHERE m.class_id = ?
       GROUP BY s.id
       ORDER BY average_marks DESC`,
      [classId]
    );

    res.json({
      classId: parseInt(classId),
      marksDistribution: marksDistribution[0] || {},
      subjectAnalytics,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching class performance', error: error.message });
  }
});

// Get student performance analytics
router.get('/student/:studentId/performance', verifyToken, async (req, res) => {
  try {
    const { studentId } = req.params;

    // Check authorization
    if (req.user.role === 'student' && req.user.id !== parseInt(studentId)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Semester-wise grades
    const [semesterPerformance] = await req.pool.query(
      `SELECT 
        m.semester,
        COUNT(DISTINCT m.subject_id) as subjects_taken,
        AVG(m.total_marks) as average_marks,
        MAX(m.total_marks) as highest_marks,
        MIN(m.total_marks) as lowest_marks
       FROM marks m
       WHERE m.student_id = ?
       GROUP BY m.semester
       ORDER BY m.semester ASC`,
      [studentId]
    );

    // Subject-wise performance
    const [subjectPerformance] = await req.pool.query(
      `SELECT 
        s.subject_name,
        s.subject_code,
        m.total_marks,
        m.grade,
        m.semester
       FROM marks m
       JOIN subjects s ON m.subject_id = s.id
       WHERE m.student_id = ?
       ORDER BY m.semester DESC, m.total_marks DESC`,
      [studentId]
    );

    // Attendance percentage
    const [[attendanceStats]] = await req.pool.query(
      `SELECT 
        COUNT(*) as total_days,
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present_days,
        ROUND(SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) as attendance_percentage
       FROM attendance 
       WHERE student_id = ?`,
      [studentId]
    );

    res.json({
      studentId: parseInt(studentId),
      semesterPerformance,
      subjectPerformance,
      attendance: attendanceStats,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching student performance', error: error.message });
  }
});

// Get department statistics
router.get('/department/:departmentId/stats', verifyToken, async (req, res) => {
  try {
    const { departmentId } = req.params;

    // Department info
    const [[deptInfo]] = await req.pool.query(
      'SELECT * FROM departments WHERE id = ?',
      [departmentId]
    );

    if (!deptInfo) {
      return res.status(404).json({ message: 'Department not found' });
    }

    // Student stats
    const [[studentStats]] = await req.pool.query(
      `SELECT 
        COUNT(*) as total_students,
        AVG(cgpa) as average_cgpa,
        MAX(cgpa) as highest_cgpa,
        MIN(cgpa) as lowest_cgpa
       FROM students WHERE department_id = ? AND is_active = TRUE`,
      [departmentId]
    );

    // Teacher stats
    const [[teacherStats]] = await req.pool.query(
      `SELECT COUNT(*) as total_teachers FROM teachers WHERE department_id = ? AND is_active = TRUE`,
      [departmentId]
    );

    // Subject stats
    const [[subjectStats]] = await req.pool.query(
      `SELECT COUNT(*) as total_subjects FROM subjects WHERE department_id = ? AND is_active = TRUE`,
      [departmentId]
    );

    res.json({
      department: deptInfo,
      studentStats,
      teacherStats,
      subjectStats,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching department stats', error: error.message });
  }
});

module.exports = router;
