const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');

// Get all announcements
router.get('/', verifyToken, async (req, res) => {
  try {
    const { limit = 10, offset = 0, role_filter } = req.query;
    const userRole = req.user.role;

    let query = `
      SELECT a.*, a.message AS content, u.name as author_name 
      FROM announcements a
      JOIN users u ON a.created_by = u.id
      WHERE (a.target_role = 'all' OR a.target_role = ? OR a.created_by = ?)
      ORDER BY a.is_pinned DESC, a.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const [announcements] = await req.pool.query(query, [
      userRole,
      req.user.id,
      parseInt(limit),
      parseInt(offset),
    ]);

    // Get total count
    const [[{ total }]] = await req.pool.query(
      `SELECT COUNT(*) as total FROM announcements WHERE target_role = 'all' OR target_role = ? OR created_by = ?`,
      [userRole, req.user.id]
    );

    res.json({
      announcements,
      pagination: { limit, offset, total },
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching announcements', error: error.message });
  }
});

// Get announcement by ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    const [[announcement]] = await req.pool.query(
      `SELECT a.*, a.message AS content, u.name as author_name FROM announcements a
       JOIN users u ON a.created_by = u.id
       WHERE a.id = ?`,
      [id]
    );

    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    // Increment view count
    await req.pool.query('UPDATE announcements SET view_count = view_count + 1 WHERE id = ?', [id]);

    res.json(announcement);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching announcement', error: error.message });
  }
});

// Create announcement (admin/teacher only)
router.post('/', verifyToken, authorize(['admin', 'teacher']), async (req, res) => {
  try {
    const { title, content, target_class_id, target_role = 'all', priority = 'medium' } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const [result] = await req.pool.query(
      `INSERT INTO announcements (title, message, created_by, target_class_id, target_role, priority)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title, content, req.user.id, target_class_id || null, target_role, priority]
    );

    res.status(201).json({
      message: 'Announcement created successfully',
      id: result.insertId,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error creating announcement', error: error.message });
  }
});

// Update announcement (creator or admin only)
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, target_role, priority, is_pinned } = req.body;

    // Check if user is the creator or admin
    const [[announcement]] = await req.pool.query(
      'SELECT created_by FROM announcements WHERE id = ?',
      [id]
    );

    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    if (announcement.created_by !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized to update this announcement' });
    }

    const updates = [];
    const values = [];

    if (title) {
      updates.push('title = ?');
      values.push(title);
    }
    if (content) {
      updates.push('message = ?');
      values.push(content);
    }
    if (target_role) {
      updates.push('target_role = ?');
      values.push(target_role);
    }
    if (priority) {
      updates.push('priority = ?');
      values.push(priority);
    }
    if (is_pinned !== undefined) {
      updates.push('is_pinned = ?');
      values.push(is_pinned);
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    values.push(id);
    await req.pool.query(
      `UPDATE announcements SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    res.json({ message: 'Announcement updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating announcement', error: error.message });
  }
});

// Delete announcement (creator or admin only)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    const [[announcement]] = await req.pool.query(
      'SELECT created_by FROM announcements WHERE id = ?',
      [id]
    );

    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    if (announcement.created_by !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized to delete this announcement' });
    }

    await req.pool.query('DELETE FROM announcements WHERE id = ?', [id]);

    res.json({ message: 'Announcement deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting announcement', error: error.message });
  }
});

module.exports = router;
