import React, { useState, useEffect, useCallback } from 'react';
import { attendanceService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Attendance = () => {
  const [attendance, setAttendance] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    student_id: '',
    class_id: '',
    attendance_date: new Date().toISOString().split('T')[0],
    status: 'Present',
  });
  const { user } = useAuth();

  const fetchAttendance = useCallback(async () => {
    try {
      setLoading(true);
      if (user.role === 'student') {
        const response = await attendanceService.getByStudent(user.id);
        setAttendance(response.data.records);
        setSummary(response.data.summary);
      } else {
        const response = await attendanceService.getAll();
        setAttendance(response.data);
      }
    } catch (err) {
      setError('Failed to fetch attendance');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchAttendance();
    }
  }, [user, fetchAttendance]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (user.role === 'teacher') {
        await attendanceService.record(formData);
        setFormData({
          student_id: '',
          class_id: '',
          attendance_date: new Date().toISOString().split('T')[0],
          status: 'Present',
        });
        setShowForm(false);
        fetchAttendance();
      }
    } catch (err) {
      setError('Failed to record attendance');
    }
  };

  if (loading) return <div className="p-8">Loading attendance...</div>;

  return (
    <div className="p-8">
      <header className="page-header mb-8">
        <div>
          <h1 className="page-title">Attendance Tracking</h1>
          <p className="page-description">Review attendance patterns, record new entries, and keep the classroom on track.</p>
        </div>
      </header>

      {error && <div className="alert-danger mb-6">{error}</div>}

      {user.role === 'student' && summary && (
        <div className="card-grid mb-8">
          <div className="card-summary bg-celadon/80 text-graphite">
            <h3>Total Days</h3>
            <p>{summary.total}</p>
          </div>
          <div className="card-summary bg-surface text-graphite">
            <h3>Present</h3>
            <p>{summary.present}</p>
          </div>
          <div className="card-summary bg-surface-muted text-graphite">
            <h3>Absent</h3>
            <p>{summary.absent}</p>
          </div>
          <div className="card-summary bg-surface text-graphite">
            <h3>Late</h3>
            <p>{summary.late}</p>
          </div>
          <div className="card-summary bg-fern/10 text-graphite">
            <h3>Attendance %</h3>
            <p>{summary.percentage}%</p>
          </div>
        </div>
      )}

      {user.role === 'teacher' && (
        <button
          onClick={() => setShowForm(!showForm)}
          className="button-primary mb-6"
        >
          {showForm ? 'Cancel' : 'Mark Attendance'}
        </button>
      )}

      {showForm && user.role === 'teacher' && (
        <div className="form-panel mb-8">
          <h2 className="text-2xl font-semibold mb-4">Mark Attendance</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="form-field">
              <label htmlFor="student_id">Student ID</label>
              <input
                id="student_id"
                type="number"
                name="student_id"
                placeholder="Student ID"
                value={formData.student_id}
                onChange={handleChange}
                className="input-base"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="class_id">Class ID</label>
              <input
                id="class_id"
                type="number"
                name="class_id"
                placeholder="Class ID"
                value={formData.class_id}
                onChange={handleChange}
                className="input-base"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="attendance_date">Date</label>
              <input
                id="attendance_date"
                type="date"
                name="attendance_date"
                value={formData.attendance_date}
                onChange={handleChange}
                className="input-base"
              />
            </div>
            <div className="form-field">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="select-base"
              >
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
                <option value="Late">Late</option>
                <option value="Excused">Excused</option>
              </select>
            </div>
            <button type="submit" className="button-primary lg:col-span-2">
              Record Attendance
            </button>
          </form>
        </div>
      )}

      <div className="table-panel">
        <div className="overflow-x-auto">
          <table className="table-card">
            <thead>
              <tr>
                <th>Date</th>
                <th>Status</th>
                <th>Class</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((record) => (
                <tr key={record.id}>
                  <td>{record.attendance_date}</td>
                  <td>
                    <span
                      className={`badge ${
                        record.status === 'Present'
                          ? 'badge-success'
                          : record.status === 'Absent'
                          ? 'badge-danger'
                          : record.status === 'Late'
                          ? 'badge-warning'
                          : 'badge-neutral'
                      }`}
                    >
                      {record.status}
                    </span>
                  </td>
                  <td>{record.class_id}</td>
                  <td>{record.remarks || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Attendance;
