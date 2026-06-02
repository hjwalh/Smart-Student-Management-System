import React, { useState, useEffect } from 'react';
import { studentService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Students = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    user_id: '',
    enrollment_number: '',
    date_of_birth: '',
    phone: '',
    address: '',
    semester: 1,
  });
  const [query, setQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const { user } = useAuth();

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const response = await studentService.getAll();
      setStudents(response.data);
    } catch (err) {
      setError('Failed to fetch students');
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
        await studentService.create(formData);
        setFormData({
          user_id: '',
          enrollment_number: '',
          date_of_birth: '',
          phone: '',
          address: '',
          semester: 1,
        });
        setShowForm(false);
        fetchStudents();
      }
    } catch (err) {
      setError('Failed to create student');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await studentService.delete(id);
        fetchStudents();
      } catch (err) {
        setError('Failed to delete student');
      }
    }
  };

  if (loading) return <div className="p-8">Loading students...</div>;

  const itemsPerPage = 10;

  const filtered = students.filter((s) => {
    const q = query.toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.email?.toLowerCase().includes(q) ||
      s.enrollment_number?.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const paged = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="container p-8">
      <h1 className="text-3xl font-bold mb-6">Students Management</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <input
            type="text"
            placeholder="Search by name, email, enrollment..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }}
            className="px-4 py-2 border border-gray-300 rounded-lg w-72"
          />
        </div>

        {user.role === 'admin' && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg mb-6 hover:bg-blue-700"
          >
            {showForm ? 'Cancel' : 'Add Student'}
          </button>
        )}
      </div>

      {showForm && user.role === 'admin' && (
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Add New Student</h2>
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
              name="enrollment_number"
              placeholder="Enrollment Number"
              value={formData.enrollment_number}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              required
            />
            <input
              type="date"
              name="date_of_birth"
              value={formData.date_of_birth}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            />
            <input
              type="tel"
              name="phone"
              placeholder="Phone"
              value={formData.phone}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            />
            <textarea
              name="address"
              placeholder="Address"
              value={formData.address}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg col-span-2"
            />
            <select
              name="semester"
              value={formData.semester}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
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
              Add Student
            </button>
          </form>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="p-4">
          <table className="w-full">
            <thead className="bg-gray-100 border-b">
              <tr>
                <th className="px-6 py-3 text-left font-semibold">Name</th>
                <th className="px-6 py-3 text-left font-semibold">Email</th>
                <th className="px-6 py-3 text-left font-semibold">Enrollment #</th>
                <th className="px-6 py-3 text-left font-semibold">Semester</th>
                <th className="px-6 py-3 text-left font-semibold">Phone</th>
                {user.role === 'admin' && <th className="px-6 py-3 text-left font-semibold">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {paged.map((student) => (
                <tr key={student.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-3">{student.name}</td>
                  <td className="px-6 py-3">{student.email}</td>
                  <td className="px-6 py-3">{student.enrollment_number}</td>
                  <td className="px-6 py-3">{student.semester}</td>
                  <td className="px-6 py-3">{student.phone}</td>
                  {user.role === 'admin' && (
                    <td className="px-6 py-3">
                      <button
                        onClick={() => handleDelete(student.user_id)}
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
        <div className="p-4 flex items-center justify-between">
          <div className="text-sm text-gray-600">Showing {paged.length} of {filtered.length} students</div>
          <div className="flex items-center space-x-2">
            <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} className="px-3 py-1 bg-gray-200 rounded">Prev</button>
            <div className="px-3 py-1">{currentPage} / {totalPages}</div>
            <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} className="px-3 py-1 bg-gray-200 rounded">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Students;
