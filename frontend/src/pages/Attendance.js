import React, { useState, useEffect } from 'react';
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

  useEffect(() => {
    if (user) {
      fetchAttendance();
    }
  }, [user]);

  const fetchAttendance = async () => {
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
      <h1 className="text-3xl font-bold mb-6">Attendance Tracking</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {user.role === 'student' && summary && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-blue-500 text-white p-4 rounded-lg">
            <p className="text-sm font-semibold">Total Days</p>
            <p className="text-2xl font-bold">{summary.total}</p>
          </div>
          <div className="bg-green-500 text-white p-4 rounded-lg">
            <p className="text-sm font-semibold">Present</p>
            <p className="text-2xl font-bold">{summary.present}</p>
          </div>
          <div className="bg-red-500 text-white p-4 rounded-lg">
            <p className="text-sm font-semibold">Absent</p>
            <p className="text-2xl font-bold">{summary.absent}</p>
          </div>
          <div className="bg-yellow-500 text-white p-4 rounded-lg">
            <p className="text-sm font-semibold">Late</p>
            <p className="text-2xl font-bold">{summary.late}</p>
          </div>
          <div className="bg-purple-500 text-white p-4 rounded-lg">
            <p className="text-sm font-semibold">Attendance %</p>
            <p className="text-2xl font-bold">{summary.percentage}%</p>
          </div>
        </div>
      )}

      {user.role === 'teacher' && (
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg mb-6 hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : 'Mark Attendance'}
        </button>
      )}

      {showForm && user.role === 'teacher' && (
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Mark Attendance</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <input
              type="number"
              name="student_id"
              placeholder="Student ID"
              value={formData.student_id}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              required
            />
            <input
              type="number"
              name="class_id"
              placeholder="Class ID"
              value={formData.class_id}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              required
            />
            <input
              type="date"
              name="attendance_date"
              value={formData.attendance_date}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            />
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Late">Late</option>
              <option value="Excused">Excused</option>
            </select>
            <button
              type="submit"
              className="col-span-2 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
            >
              Record Attendance
            </button>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-6 py-3 text-left font-semibold">Date</th>
              <th className="px-6 py-3 text-left font-semibold">Status</th>
              <th className="px-6 py-3 text-left font-semibold">Class</th>
              <th className="px-6 py-3 text-left font-semibold">Remarks</th>
            </tr>
          </thead>
          <tbody>
            {attendance.map((record) => (
              <tr key={record.id} className="border-b hover:bg-gray-50">
                <td className="px-6 py-3">{record.attendance_date}</td>
                <td className="px-6 py-3">
                  <span
                    className={`px-2 py-1 rounded-full text-sm font-semibold ${
                      record.status === 'Present'
                        ? 'bg-green-100 text-green-800'
                        : record.status === 'Absent'
                        ? 'bg-red-100 text-red-800'
                        : record.status === 'Late'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {record.status}
                  </span>
                </td>
                <td className="px-6 py-3">{record.class_id}</td>
                <td className="px-6 py-3">{record.remarks || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Attendance;
