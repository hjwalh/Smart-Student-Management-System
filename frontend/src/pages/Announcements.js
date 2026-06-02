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
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Announcements</h1>
        {canCreate && (
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            {showCreate ? 'Cancel' : 'New Announcement'}
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {showCreate && canCreate && (
        <form onSubmit={handleCreate} className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div className="grid gap-4 md:grid-cols-2">
            <input
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Title"
              className="px-4 py-2 border border-gray-300 rounded-lg"
              required
            />
            <select
              name="target_role"
              value={formData.target_role}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option value="all">All Users</option>
              <option value="admin">Admin</option>
              <option value="teacher">Teachers</option>
              <option value="student">Students</option>
            </select>
            <input
              name="target_class_id"
              value={formData.target_class_id}
              onChange={handleChange}
              placeholder="Class ID (optional)"
              className="px-4 py-2 border border-gray-300 rounded-lg"
            />
            <select
              name="priority"
              value={formData.priority}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
              <option value="high">High Priority</option>
            </select>
          </div>
          <textarea
            name="content"
            value={formData.content}
            onChange={handleChange}
            className="w-full mt-4 px-4 py-2 border border-gray-300 rounded-lg"
            rows="5"
            placeholder="Announcement content"
            required
          />
          <button type="submit" className="mt-4 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
            Publish Announcement
          </button>
        </form>
      )}

      <div className="grid gap-6">
        {announcements.length === 0 ? (
          <div className="bg-white rounded-lg shadow-lg p-8 text-center text-gray-600">
            No announcements available yet.
          </div>
        ) : (
          announcements.map((announcement) => (
            <div key={announcement.id} className="bg-white rounded-lg shadow-lg p-6 border border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-semibold">{announcement.title}</h2>
                <span className="text-sm text-gray-500">{new Date(announcement.created_at).toLocaleDateString()}</span>
              </div>
              <p className="text-gray-700 mb-4">{announcement.content}</p>
              <div className="flex flex-wrap gap-3 text-sm text-gray-500">
                <span>Target: {announcement.target_role}</span>
                <span>Priority: {announcement.priority}</span>
                {announcement.is_pinned && <span className="font-semibold text-blue-600">Pinned</span>}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Announcements;
