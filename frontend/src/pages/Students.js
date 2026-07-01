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
    <div className="p-8">
      <header className="page-header mb-8">
        <div>
          <h1 className="page-title">Students Management</h1>
          <p className="page-description">Search, review, and manage student records with a modern interface.</p>
        </div>
        {user.role === 'admin' && (
          <button onClick={() => setShowForm(!showForm)} className="button-primary">
            {showForm ? 'Cancel' : 'Add Student'}
          </button>
        )}
      </header>

      {error && <div className="alert-danger mb-6">{error}</div>}

      <div className="grid gap-6 mb-8 lg:grid-cols-[minmax(220px,1fr)_auto] items-end">
        <input
          type="text"
          placeholder="Search by name, email or enrollment"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }}
          className="input-base"
        />
      </div>

      {showForm && user.role === 'admin' && (
        <div className="form-panel mb-8">
          <h2 className="text-2xl font-semibold mb-5">Add New Student</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="form-field">
              <label htmlFor="user_id">User ID</label>
              <input
                id="user_id"
                type="number"
                name="user_id"
                placeholder="User ID"
                value={formData.user_id}
                onChange={handleChange}
                className="input-base"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="enrollment_number">Enrollment Number</label>
              <input
                id="enrollment_number"
                type="text"
                name="enrollment_number"
                placeholder="Enrollment Number"
                value={formData.enrollment_number}
                onChange={handleChange}
                className="input-base"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="date_of_birth">Date of Birth</label>
              <input
                id="date_of_birth"
                type="date"
                name="date_of_birth"
                value={formData.date_of_birth}
                onChange={handleChange}
                className="input-base"
              />
            </div>

            <div className="form-field">
              <label htmlFor="phone">Phone</label>
              <input
                id="phone"
                type="tel"
                name="phone"
                placeholder="Phone"
                value={formData.phone}
                onChange={handleChange}
                className="input-base"
              />
            </div>

            <div className="form-field lg:col-span-2">
              <label htmlFor="address">Address</label>
              <textarea
                id="address"
                name="address"
                placeholder="Address"
                value={formData.address}
                onChange={handleChange}
                className="textarea-base"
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

            <button type="submit" className="button-primary w-full lg:col-span-2">
              Add Student
            </button>
          </form>
        </div>
      )}

      <div className="table-panel">
        <div className="overflow-x-auto">
          <table className="table-card">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Enrollment #</th>
                <th>Course</th>
                <th>Semester</th>
                <th>CGPA</th>
                <th>Phone</th>
                {user.role === 'admin' && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {paged.map((student) => (
                <tr key={student.id}>
                  <td>{student.name}</td>
                  <td>{student.email}</td>
                  <td>{student.enrollment_number}</td>
                  <td>{student.course || '—'}</td>
                  <td>{student.semester}</td>
                  <td>{student.cgpa ?? '—'}</td>
                  <td>{student.phone || '—'}</td>
                  {user.role === 'admin' && (
                    <td>
                      <button
                        onClick={() => handleDelete(student.user_id)}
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
        <div className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-text-muted">Showing {paged.length} of {filtered.length} students</div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="button-outline"
            >
              Prev
            </button>
            <div className="px-3 py-2 rounded-full border border-surface-muted text-sm bg-surface-muted">
              {currentPage} / {totalPages}
            </div>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="button-outline"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Students;
