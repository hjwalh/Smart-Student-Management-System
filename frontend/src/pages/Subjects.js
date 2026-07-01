import React, { useState, useEffect } from 'react';
import { subjectService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Subjects = () => {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    subject_code: '',
    subject_name: '',
    credits: 3,
    prerequisite_id: '',
    semester: 1,
    department_id: 1,
    max_marks: 100,
  });
  const { user } = useAuth();

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      const response = await subjectService.getAll();
      setSubjects(response.data);
    } catch (err) {
      setError('Failed to fetch subjects');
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (user.role === 'admin') {
        await subjectService.create(formData);
        setFormData({
          subject_code: '',
          subject_name: '',
          credits: 3,
          prerequisite_id: '',
          semester: 1,
          department_id: 1,
          max_marks: 100,
        });
        setShowForm(false);
        fetchSubjects();
      }
    } catch (err) {
      setError('Failed to create subject');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await subjectService.delete(id);
        fetchSubjects();
      } catch (err) {
        setError('Failed to delete subject');
      }
    }
  };

  if (loading) return <div className="p-8">Loading subjects...</div>;

  return (
    <div className="p-8">
      <header className="page-header mb-8">
        <div>
          <h1 className="page-title">Subjects & Curriculum</h1>
          <p className="page-description">Manage courses, credits, and prerequisites from a cleaner curriculum dashboard.</p>
        </div>
      </header>

      {error && <div className="alert-danger mb-6">{error}</div>}

      {user.role === 'admin' && (
        <button onClick={() => setShowForm(!showForm)} className="button-primary mb-6">
          {showForm ? 'Cancel' : 'Add Subject'}
        </button>
      )}

      {showForm && user.role === 'admin' && (
        <div className="form-panel mb-8">
          <h2 className="text-2xl font-semibold mb-4">Add New Subject</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="form-field">
              <label htmlFor="subject_code">Subject Code</label>
              <input
                id="subject_code"
                type="text"
                name="subject_code"
                placeholder="Subject Code"
                value={formData.subject_code}
                onChange={handleChange}
                className="input-base"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="subject_name">Subject Name</label>
              <input
                id="subject_name"
                type="text"
                name="subject_name"
                placeholder="Subject Name"
                value={formData.subject_name}
                onChange={handleChange}
                className="input-base"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="credits">Credits</label>
              <input
                id="credits"
                type="number"
                name="credits"
                placeholder="Credits"
                value={formData.credits}
                onChange={handleChange}
                className="input-base"
                min="1"
                max="6"
              />
            </div>
            <div className="form-field">
              <label htmlFor="prerequisite_id">Prerequisite Subject ID</label>
              <input
                id="prerequisite_id"
                type="number"
                name="prerequisite_id"
                placeholder="Prerequisite Subject ID"
                value={formData.prerequisite_id}
                onChange={handleChange}
                className="input-base"
              />
            </div>
            <div className="form-field">
              <label htmlFor="max_marks">Max Marks</label>
              <input
                id="max_marks"
                type="number"
                name="max_marks"
                placeholder="Max Marks"
                value={formData.max_marks}
                onChange={handleChange}
                className="input-base"
                min="0"
              />
            </div>
            <div className="form-field">
              <label htmlFor="semester">Semester</label>
              <select
                id="semester"
                name="semester"
                value={formData.semester}
                onChange={handleChange}
                className="select-base"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="button-primary lg:col-span-2">
              Add Subject
            </button>
          </form>
        </div>
      )}

      <div className="table-panel">
        <div className="overflow-x-auto">
          <table className="table-card">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Credits</th>
                <th>Semester</th>
                <th>Prerequisite</th>
                {user.role === 'admin' && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {subjects.map((subject) => (
                <tr key={subject.id}>
                  <td>{subject.subject_code}</td>
                  <td>{subject.subject_name}</td>
                  <td>{subject.credits}</td>
                  <td>Semester {subject.semester}</td>
                  <td>{subject.prerequisite_name || subject.department_name || '—'}</td>
                  {user.role === 'admin' && (
                    <td>
                      <button
                        onClick={() => handleDelete(subject.id)}
                        className="button-outline text-danger"
                      >
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Subjects;
