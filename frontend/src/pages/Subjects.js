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
      <h1 className="text-3xl font-bold mb-6">Subjects & Curriculum</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {user.role === 'admin' && (
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg mb-6 hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : 'Add Subject'}
        </button>
      )}

      {showForm && user.role === 'admin' && (
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Add New Subject</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <input
              type="text"
              name="subject_code"
              placeholder="Subject Code"
              value={formData.subject_code}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              required
            />
            <input
              type="text"
              name="subject_name"
              placeholder="Subject Name"
              value={formData.subject_name}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              required
            />
            <input
              type="number"
              name="credits"
              placeholder="Credits"
              value={formData.credits}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              min="1"
              max="6"
            />
            <input
              type="number"
              name="prerequisite_id"
              placeholder="Prerequisite Subject ID"
              value={formData.prerequisite_id}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            />
            <input
              type="number"
              name="max_marks"
              placeholder="Max Marks"
              value={formData.max_marks}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              min="0"
            />
            <select
              name="semester"
              value={formData.semester}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg col-span-2"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="col-span-2 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
            >
              Add Subject
            </button>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-6 py-3 text-left font-semibold">Code</th>
              <th className="px-6 py-3 text-left font-semibold">Name</th>
              <th className="px-6 py-3 text-left font-semibold">Credits</th>
              <th className="px-6 py-3 text-left font-semibold">Semester</th>
              <th className="px-6 py-3 text-left font-semibold">Prerequisite</th>
              {user.role === 'admin' && <th className="px-6 py-3 text-left font-semibold">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {subjects.map((subject) => (
              <tr key={subject.id} className="border-b hover:bg-gray-50">
                <td className="px-6 py-3">{subject.subject_code}</td>
                <td className="px-6 py-3">{subject.subject_name}</td>
                <td className="px-6 py-3">{subject.credits}</td>
                <td className="px-6 py-3">Semester {subject.semester}</td>
                <td className="px-6 py-3">{subject.prerequisite_name || subject.department_name || '-'}</td>
                {user.role === 'admin' && (
                  <td className="px-6 py-3">
                    <button
                      onClick={() => handleDelete(subject.id)}
                      className="text-red-600 hover:text-red-800 font-semibold"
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
  );
};

export default Subjects;
