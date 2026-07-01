import React, { useEffect, useState } from 'react';
import { announcementsService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Announcements = () => {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    target_class_id: '',
    target_role: 'all',
    priority: 'medium',
  });
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const response = await announcementsService.getAll();
      setAnnouncements(response.data.announcements || response.data);
      setError('');
    } catch (err) {
      setError('Failed to load announcements.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await announcementsService.create({
        ...formData,
        target_class_id: formData.target_class_id || null,
      });
      setFormData({ title: '', content: '', target_class_id: '', target_role: 'all', priority: 'medium' });
      setShowCreate(false);
      fetchAnnouncements();
    } catch (err) {
      setError('Failed to create announcement.');
    }
  };

  const canCreate = user?.role === 'admin' || user?.role === 'teacher';

  if (loading) {
    return <div className="p-8">Loading announcements...</div>;
  }

  return (
    <div className="p-8">
      <header className="page-header mb-8">
        <div>
          <h1 className="page-title">Announcements</h1>
          <p className="page-description">Share updates and notices with your institution instantly.</p>
        </div>
        {canCreate && (
          <button onClick={() => setShowCreate(!showCreate)} className="button-primary">
            {showCreate ? 'Cancel' : 'New Announcement'}
          </button>
        )}
      </header>

      {error && <div className="alert-danger mb-6">{error}</div>}

      {showCreate && canCreate && (
        <form onSubmit={handleCreate} className="form-panel mb-8">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="form-field">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Title"
                className="input-base"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="target_role">Target Audience</label>
              <select
                id="target_role"
                name="target_role"
                value={formData.target_role}
                onChange={handleChange}
                className="select-base"
              >
                <option value="all">All Users</option>
                <option value="admin">Admin</option>
                <option value="teacher">Teachers</option>
                <option value="student">Students</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="target_class_id">Class ID</label>
              <input
                id="target_class_id"
                name="target_class_id"
                value={formData.target_class_id}
                onChange={handleChange}
                placeholder="Class ID (optional)"
                className="input-base"
              />
            </div>
            <div className="form-field">
              <label htmlFor="priority">Priority</label>
              <select
                id="priority"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="select-base"
              >
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
                <option value="high">High Priority</option>
              </select>
            </div>
          </div>
          <div className="form-field mt-4">
            <label htmlFor="content">Content</label>
            <textarea
              id="content"
              name="content"
              value={formData.content}
              onChange={handleChange}
              className="textarea-base"
              rows="5"
              placeholder="Announcement content"
              required
            />
          </div>
          <button type="submit" className="button-primary">
            Publish Announcement
          </button>
        </form>
      )}

      <div className="section-grid">
        {announcements.length === 0 ? (
          <div className="empty-state">
            No announcements available yet.
          </div>
        ) : (
          announcements.map((announcement) => (
            <div key={announcement.id} className="card-panel border border-surface-muted">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-xl font-semibold mb-2">{announcement.title}</h2>
                  <p className="text-text-muted text-sm">{new Date(announcement.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex flex-wrap gap-2 text-sm text-text-secondary">
                  <span className="badge badge-neutral">Target: {announcement.target_role}</span>
                  <span className="badge badge-warning">Priority: {announcement.priority}</span>
                  {announcement.is_pinned && <span className="badge badge-success">Pinned</span>}
                </div>
              </div>
              <p className="text-text-secondary leading-7">{announcement.content}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Announcements;
