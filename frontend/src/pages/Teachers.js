import React, { useState, useEffect } from 'react';
import { teacherService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Teachers = () => {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    user_id: '',
    employee_id: '',
    department_id: '',
    qualification: '',
    specialization: '',
    experience_years: 0,
  });
  const { user } = useAuth();

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      const response = await teacherService.getAll();
      setTeachers(response.data);
    } catch (err) {
      setError('Failed to fetch teachers');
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
        await teacherService.create(formData);
        setFormData({
          user_id: '',
          employee_id: '',
          department_id: '',
          qualification: '',
          specialization: '',
          experience_years: 0,
        });
        setShowForm(false);
        fetchTeachers();
      }
    } catch (err) {
      setError('Failed to create teacher');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await teacherService.delete(id);
        fetchTeachers();
      } catch (err) {
        setError('Failed to delete teacher');
      }
    }
  };

  if (loading) return <div className="p-8">Loading teachers...</div>;

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6">Teachers Management</h1>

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
          {showForm ? 'Cancel' : 'Add Teacher'}
        </button>
      )}

      {showForm && user.role === 'admin' && (
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Add New Teacher</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <input
              type="number"
              name="user_id"
              placeholder="User ID"
              value={formData.user_id}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              required
            />
            <input
              type="text"
              name="employee_id"
              placeholder="Employee ID"
              value={formData.employee_id}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              required
            />
            <input
              type="text"
              name="department_id"
              placeholder="Department ID"
              value={formData.department_id}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            />
            <input
              type="text"
              name="qualification"
              placeholder="Qualification"
              value={formData.qualification}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            />
            <input
              type="text"
              name="specialization"
              placeholder="Specialization"
              value={formData.specialization}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg col-span-2"
            />
            <button
              type="submit"
              className="col-span-2 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
            >
              Add Teacher
            </button>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-6 py-3 text-left font-semibold">Name</th>
              <th className="px-6 py-3 text-left font-semibold">Email</th>
              <th className="px-6 py-3 text-left font-semibold">Employee ID</th>
              <th className="px-6 py-3 text-left font-semibold">Department</th>
              <th className="px-6 py-3 text-left font-semibold">Qualification</th>
              <th className="px-6 py-3 text-left font-semibold">Specialization</th>
              {user.role === 'admin' && <th className="px-6 py-3 text-left font-semibold">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {teachers.map((teacher) => (
              <tr key={teacher.id} className="border-b hover:bg-gray-50">
                <td className="px-6 py-3">{teacher.name}</td>
                <td className="px-6 py-3">{teacher.email}</td>
                <td className="px-6 py-3">{teacher.employee_id}</td>
                <td className="px-6 py-3">{teacher.department_name || 'N/A'}</td>
                <td className="px-6 py-3">{teacher.qualification}</td>
                <td className="px-6 py-3">{teacher.specialization}</td>
                {user.role === 'admin' && (
                  <td className="px-6 py-3">
                    <button
                      onClick={() => handleDelete(teacher.user_id)}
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

export default Teachers;
