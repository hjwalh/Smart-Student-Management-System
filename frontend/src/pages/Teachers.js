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
      <header className="page-header mb-8">
        <div>
          <h1 className="page-title">Teachers Management</h1>
          <p className="page-description">Add staff, review faculty details, and manage teaching assignments.</p>
        </div>
      </header>

      {error && <div className="alert-danger mb-6">{error}</div>}

      {user.role === 'admin' && (
        <button onClick={() => setShowForm(!showForm)} className="button-primary mb-6">
          {showForm ? 'Cancel' : 'Add Teacher'}
        </button>
      )}

      {showForm && user.role === 'admin' && (
        <div className="form-panel mb-8">
          <h2 className="text-2xl font-semibold mb-4">Add New Teacher</h2>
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
              <label htmlFor="employee_id">Employee ID</label>
              <input
                id="employee_id"
                type="text"
                name="employee_id"
                placeholder="Employee ID"
                value={formData.employee_id}
                onChange={handleChange}
                className="input-base"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="department_id">Department ID</label>
              <input
                id="department_id"
                type="text"
                name="department_id"
                placeholder="Department ID"
                value={formData.department_id}
                onChange={handleChange}
                className="input-base"
              />
            </div>
            <div className="form-field">
              <label htmlFor="qualification">Qualification</label>
              <input
                id="qualification"
                type="text"
                name="qualification"
                placeholder="Qualification"
                value={formData.qualification}
                onChange={handleChange}
                className="input-base"
              />
            </div>
            <div className="form-field lg:col-span-2">
              <label htmlFor="specialization">Specialization</label>
              <input
                id="specialization"
                type="text"
                name="specialization"
                placeholder="Specialization"
                value={formData.specialization}
                onChange={handleChange}
                className="input-base"
              />
            </div>
            <button type="submit" className="button-primary lg:col-span-2">
              Add Teacher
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
                <th>Employee ID</th>
                <th>Department</th>
                <th>Qualification</th>
                <th>Specialization</th>
                <th>Experience</th>
                {user.role === 'admin' && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {teachers.map((teacher) => (
                <tr key={teacher.id}>
                  <td>{teacher.name}</td>
                  <td>{teacher.email}</td>
                  <td>{teacher.employee_id}</td>
                  <td>{teacher.department_name || 'N/A'}</td>
                  <td>{teacher.qualification || '—'}</td>
                  <td>{teacher.specialization || '—'}</td>
                  <td>{teacher.experience_years ?? 0} yrs</td>
                  {user.role === 'admin' && (
                    <td>
                      <button
                        onClick={() => handleDelete(teacher.user_id)}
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

export default Teachers;
