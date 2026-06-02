const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');

// Get all subjects
router.get('/', verifyToken, async (req, res) => {
  try {
    const pool = req.pool;
    const [subjects] = await pool.query(
      `SELECT s.*, d.name as department_name, p.subject_name as prerequisite_name 
       FROM subjects s
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN subjects p ON s.prerequisite_id = p.id
       WHERE s.is_active = TRUE
       ORDER BY s.semester ASC, s.subject_name ASC`
    );
    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch subjects', error: error.message });
  }
});

// Get subject by ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const pool = req.pool;
    const [subjects] = await pool.query(
      `SELECT s.*, d.name as department_name, p.subject_name as prerequisite_name 
       FROM subjects s
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN subjects p ON s.prerequisite_id = p.id
       WHERE s.id = ? AND s.is_active = TRUE`,
      [req.params.id]
    );
    
    if (subjects.length === 0) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    res.json(subjects[0]);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch subject', error: error.message });
  }
});

// Create subject (Admin only)
router.post('/', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const pool = req.pool;
    const { subject_code, subject_name, credits, prerequisite_id, semester, department_id, max_marks } = req.body;

    await pool.query(
      'INSERT INTO subjects (subject_code, subject_name, credits, prerequisite_id, semester, department_id, max_marks, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)',
      [subject_code, subject_name, credits || 3, prerequisite_id || null, semester, department_id, max_marks || 100]
    );

    res.status(201).json({ message: 'Subject created successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create subject', error: error.message });
  }
});

// Update subject (Admin only)
router.put('/:id', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const pool = req.pool;
    const { subject_code, subject_name, credits, prerequisite_id, semester, department_id, max_marks } = req.body;

    await pool.query(
      'UPDATE subjects SET subject_code = ?, subject_name = ?, credits = ?, prerequisite_id = ?, semester = ?, department_id = ?, max_marks = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [subject_code, subject_name, credits || 3, prerequisite_id || null, semester, department_id, max_marks || 100, req.params.id]
    );

    res.json({ message: 'Subject updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update subject', error: error.message });
  }
});

// Delete subject (Admin only)
router.delete('/:id', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const pool = req.pool;
    await pool.query('UPDATE subjects SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [req.params.id]);
    res.json({ message: 'Subject deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete subject', error: error.message });
  }
});

module.exports = router;
