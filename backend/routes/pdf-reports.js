const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');
const PDFDocument = require('pdfkit');

// Generate student grade report as PDF
router.get('/student/:studentId/grades/:semester/pdf', verifyToken, async (req, res) => {
  try {
    const { studentId, semester } = req.params;

    // Check authorization
    if (req.user.role === 'student' && req.user.id !== parseInt(studentId)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Get student info
    const [[student]] = await req.pool.query(
      `SELECT u.name, s.enrollment_number, s.cgpa, d.name as department_name
       FROM users u
       LEFT JOIN students s ON u.id = s.user_id
       LEFT JOIN departments d ON s.department_id = d.id
       WHERE u.id = ?`,
      [studentId]
    );

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Get grades
    const [grades] = await req.pool.query(
      `SELECT m.*, s.name as subject_name, s.code as subject_code, gs.grade, gs.grade_point, s.credits
       FROM marks m
       JOIN subjects s ON m.subject_id = s.id
       LEFT JOIN grading_scales gs ON m.grade_id = gs.id
       WHERE m.student_id = ? AND m.semester = ?
       ORDER BY s.name ASC`,
      [studentId, semester]
    );

    // Create PDF
    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="grades_${studentId}_${semester}.pdf"`);

    doc.pipe(res);

    // Header
    doc.fontSize(20).text('Grade Report', { align: 'center' });
    doc.fontSize(10).text(`SSMS - Smart Student Management System`, { align: 'center' });
    doc.moveDown();

    // Student Info
    doc.fontSize(12).text('Student Information', { underline: true });
    doc.fontSize(10);
    doc.text(`Name: ${student.name}`);
    doc.text(`Enrollment Number: ${student.enrollment_number}`);
    doc.text(`Department: ${student.department_name || 'N/A'}`);
    doc.text(`CGPA: ${student.cgpa || 'N/A'}`);
    doc.text(`Semester: ${semester}`);
    doc.moveDown();

    // Grades Table
    doc.fontSize(12).text('Grade Details', { underline: true });
    doc.moveDown(0.5);

    const tableTop = doc.y;
    const col1 = 50;
    const col2 = 150;
    const col3 = 250;
    const col4 = 320;
    const col5 = 380;
    const col6 = 440;
    const rowHeight = 20;

    // Table header
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Subject Code', col1, tableTop);
    doc.text('Subject Name', col2, tableTop);
    doc.text('Internal', col3, tableTop);
    doc.text('External', col4, tableTop);
    doc.text('Total', col5, tableTop);
    doc.text('Grade', col6, tableTop);

    // Table rows
    doc.font('Helvetica');
    let currentY = tableTop + rowHeight;

    grades.forEach((grade) => {
      doc.text(grade.subject_code || '', col1, currentY);
      doc.text(grade.subject_name, col2, currentY);
      doc.text(grade.internal_marks.toFixed(2), col3, currentY);
      doc.text(grade.external_marks.toFixed(2), col4, currentY);
      doc.text(grade.total_marks.toFixed(2), col5, currentY);
      doc.text(grade.grade || 'N/A', col6, currentY);
      currentY += rowHeight;
    });

    // Summary
    doc.moveDown(2);
    const totalMarks = grades.reduce((sum, g) => sum + g.total_marks, 0);
    const avgMarks = grades.length > 0 ? (totalMarks / grades.length).toFixed(2) : '0.00';
    const highestMarks = grades.length > 0 ? Math.max(...grades.map(g => g.total_marks)).toFixed(2) : '0.00';
    const lowestMarks = grades.length > 0 ? Math.min(...grades.map(g => g.total_marks)).toFixed(2) : '0.00';

    doc.fontSize(11).text('Summary', { underline: true });
    doc.fontSize(10);
    doc.text(`Total Subjects: ${grades.length}`);
    doc.text(`Average Marks: ${avgMarks}`);
    doc.text(`Highest Marks: ${highestMarks}`);
    doc.text(`Lowest Marks: ${lowestMarks}`);

    // Footer
    doc.moveDown(2);
    doc.fontSize(9).text(`Generated on: ${new Date().toLocaleDateString()}`, { align: 'center', color: '#999999' });

    doc.end();
  } catch (error) {
    res.status(500).json({ message: 'Error generating PDF', error: error.message });
  }
});

// Generate attendance report as PDF
router.get('/attendance/:studentId/pdf', verifyToken, async (req, res) => {
  try {
    const { studentId } = req.params;
    const { startDate, endDate } = req.query;

    // Check authorization
    if (req.user.role === 'student' && req.user.id !== parseInt(studentId)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Get student info
    const [[student]] = await req.pool.query(
      `SELECT u.name, s.enrollment_number FROM users u
       LEFT JOIN students s ON u.id = s.user_id
       WHERE u.id = ?`,
      [studentId]
    );

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Get attendance records
    let query = `
      SELECT a.attendance_date, a.status, c.name as class_name, s.name as subject_name
      FROM attendance a
      JOIN classes c ON a.class_id = c.id
      JOIN subjects s ON c.subject_id = s.id
      WHERE a.student_id = ?
    `;

    const params = [studentId];

    if (startDate) {
      query += ` AND a.attendance_date >= ?`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND a.attendance_date <= ?`;
      params.push(endDate);
    }

    query += ` ORDER BY a.attendance_date DESC`;

    const [attendance] = await req.pool.query(query, params);

    // Create PDF
    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="attendance_${studentId}.pdf"`);

    doc.pipe(res);

    // Header
    doc.fontSize(20).text('Attendance Report', { align: 'center' });
    doc.fontSize(10).text(`SSMS - Smart Student Management System`, { align: 'center' });
    doc.moveDown();

    // Student Info
    doc.fontSize(12).text('Student Information', { underline: true });
    doc.fontSize(10);
    doc.text(`Name: ${student.name}`);
    doc.text(`Enrollment Number: ${student.enrollment_number}`);
    if (startDate || endDate) {
      doc.text(`Period: ${startDate || 'N/A'} to ${endDate || 'N/A'}`);
    }
    doc.moveDown();

    // Attendance Summary
    const presentCount = attendance.filter(a => a.status === 'Present').length;
    const absentCount = attendance.filter(a => a.status === 'Absent').length;
    const lateCount = attendance.filter(a => a.status === 'Late').length;
    const excusedCount = attendance.filter(a => a.status === 'Excused').length;
    const attendancePercentage = attendance.length > 0 ? ((presentCount / attendance.length) * 100).toFixed(2) : '0.00';

    doc.fontSize(11).text('Attendance Summary', { underline: true });
    doc.fontSize(10);
    doc.text(`Total Records: ${attendance.length}`);
    doc.text(`Present: ${presentCount}`);
    doc.text(`Absent: ${absentCount}`);
    doc.text(`Late: ${lateCount}`);
    doc.text(`Excused: ${excusedCount}`);
    doc.text(`Attendance Percentage: ${attendancePercentage}%`);
    doc.moveDown();

    // Details Table
    doc.fontSize(11).text('Attendance Details', { underline: true });
    doc.moveDown(0.5);

    const tableTop = doc.y;
    const col1 = 50;
    const col2 = 150;
    const col3 = 280;
    const col4 = 450;
    const rowHeight = 20;

    // Table header
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Date', col1, tableTop);
    doc.text('Class', col2, tableTop);
    doc.text('Subject', col3, tableTop);
    doc.text('Status', col4, tableTop);

    // Table rows
    doc.font('Helvetica');
    let currentY = tableTop + rowHeight;

    attendance.slice(0, 50).forEach((record) => {
      const dateStr = new Date(record.attendance_date).toLocaleDateString();
      doc.text(dateStr, col1, currentY);
      doc.text(record.class_name, col2, currentY);
      doc.text(record.subject_name, col3, currentY);
      doc.text(record.status, col4, currentY);
      currentY += rowHeight;
    });

    if (attendance.length > 50) {
      doc.text(`... and ${attendance.length - 50} more records`, 50, currentY);
    }

    // Footer
    doc.moveDown(2);
    doc.fontSize(9).text(`Generated on: ${new Date().toLocaleDateString()}`, { align: 'center', color: '#999999' });

    doc.end();
  } catch (error) {
    res.status(500).json({ message: 'Error generating PDF', error: error.message });
  }
});

module.exports = router;
