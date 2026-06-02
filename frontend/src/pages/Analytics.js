import React, { useEffect, useState } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { analyticsService } from '../services/api';
import { useAuth } from '../context/AuthContext';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

const Analytics = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [trendData, setTrendData] = useState(null);
  const [classId, setClassId] = useState('');
  const [classPerformance, setClassPerformance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        if (user.role === 'admin') {
          const response = await analyticsService.getDashboardStats();
          setStats(response.data || {});
          const trends = await analyticsService.getAttendanceTrends({ days: 30 });
          setTrendData(trends.data?.trends || []);
        } else if (user.role === 'teacher') {
          const trends = await analyticsService.getAttendanceTrends({ days: 30 });
          setTrendData(trends.data?.trends || []);
        } else if (user.role === 'student') {
          const studentPerf = await analyticsService.getStudentPerformance(user.id);
          setClassPerformance(studentPerf.data);
          const trends = await analyticsService.getAttendanceTrends({ days: 30 });
          setTrendData(trends.data?.trends || []);
        }
        setError('');
      } catch (err) {
        console.error('Analytics load error:', err);
        setError(err?.response?.data?.message || err.message || 'Unable to load analytics data.');
      } finally {
        setLoading(false);
      }
    };

    if (!user) return;
    loadDashboard();
  }, [user]);

  if (!user) {
    return <div className="p-8">Loading analytics...</div>;
  }

  const loadClassPerformance = async () => {
    try {
      if (!classId) return;
      setLoading(true);
      const response = await analyticsService.getClassPerformance(classId);
      setClassPerformance(response.data);
      setError('');
    } catch (err) {
      setError('Unable to load class performance.');
      setClassPerformance(null);
    } finally {
      setLoading(false);
    }
  };

  const chartData = {
    labels: trendData?.map((row) => new Date(row.date).toLocaleDateString()) || [],
    datasets: [
      {
        label: 'Present',
        data: trendData?.map((row) => row.present) || [],
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.25)',
        tension: 0.4,
      },
      {
        label: 'Absent',
        data: trendData?.map((row) => row.absent) || [],
        borderColor: '#ef4444',
        backgroundColor: 'rgba(239, 68, 68, 0.25)',
        tension: 0.4,
      },
      {
        label: 'Late',
        data: trendData?.map((row) => row.late) || [],
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.25)',
        tension: 0.4,
      },
    ],
  };

  if (loading) {
    return <div className="p-8">Loading analytics...</div>;
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6">Analytics & Insights</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {user.role === 'admin' && stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-blue-500 text-white p-6 rounded-lg shadow-lg">
            <p className="text-sm uppercase tracking-wide">Students</p>
            <p className="text-3xl font-bold mt-4">{stats.users.total_students}</p>
          </div>
          <div className="bg-green-500 text-white p-6 rounded-lg shadow-lg">
            <p className="text-sm uppercase tracking-wide">Teachers</p>
            <p className="text-3xl font-bold mt-4">{stats.users.total_teachers}</p>
          </div>
          <div className="bg-purple-500 text-white p-6 rounded-lg shadow-lg">
            <p className="text-sm uppercase tracking-wide">Subjects</p>
            <p className="text-3xl font-bold mt-4">{stats.subjects.total_subjects}</p>
          </div>
          <div className="bg-orange-500 text-white p-6 rounded-lg shadow-lg">
            <p className="text-sm uppercase tracking-wide">Attendance %</p>
            <p className="text-3xl font-bold mt-4">{(Number(stats?.attendance?.attendance_percentage ?? 0)).toFixed(2)}%</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
        <h2 className="text-2xl font-bold mb-4">Attendance Trends (Last 30 days)</h2>
        {trendData?.length > 0 ? (
          <Line data={chartData} options={{ responsive: true, plugins: { legend: { position: 'bottom' } } }} />
        ) : (
          <p className="text-gray-600">No attendance trend data available.</p>
        )}
      </div>

      {user.role === 'teacher' && (
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-bold mb-4">Class Performance</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <input
              type="text"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              placeholder="Class ID"
              className="px-4 py-2 border border-gray-300 rounded-lg"
            />
            <button
              onClick={loadClassPerformance}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              Load Class
            </button>
          </div>
          {classPerformance && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-50 p-4 rounded-lg">
                <p className="text-sm uppercase tracking-wide text-gray-500">Average Marks</p>
                <p className="text-3xl font-bold mt-2 text-slate-900">{classPerformance.marksDistribution?.average_marks || 'N/A'}</p>
              </div>
              <div className="bg-slate-50 p-4 rounded-lg">
                <p className="text-sm uppercase tracking-wide text-gray-500">Highest Marks</p>
                <p className="text-3xl font-bold mt-2 text-slate-900">{classPerformance.marksDistribution?.highest_marks || 'N/A'}</p>
              </div>
              <div className="bg-slate-50 p-4 rounded-lg">
                <p className="text-sm uppercase tracking-wide text-gray-500">Lowest Marks</p>
                <p className="text-3xl font-bold mt-2 text-slate-900">{classPerformance.marksDistribution?.lowest_marks || 'N/A'}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {user.role === 'student' && classPerformance && (
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4">Your Performance Summary</h2>

          {/* Attendance stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-slate-50 p-4 rounded-lg">
              <p className="text-sm uppercase tracking-wide text-gray-500">Attendance %</p>
              <p className="text-3xl font-bold mt-2 text-slate-900">{classPerformance.attendance?.attendance_percentage ?? 'N/A'}%</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-lg">
              <p className="text-sm uppercase tracking-wide text-gray-500">Days Present</p>
              <p className="text-3xl font-bold mt-2 text-slate-900">{classPerformance.attendance?.present_days ?? 'N/A'}</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-lg">
              <p className="text-sm uppercase tracking-wide text-gray-500">Total Attendance Records</p>
              <p className="text-3xl font-bold mt-2 text-slate-900">{classPerformance.attendance?.total_days ?? 'N/A'}</p>
            </div>
          </div>

          {/* Semester-wise performance table */}
          <div className="mb-6">
            <h3 className="text-xl font-semibold mb-3">Semester-wise Performance</h3>
            {classPerformance.semesterPerformance?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                  <thead>
                    <tr>
                      <th className="px-4 py-2 border">Semester</th>
                      <th className="px-4 py-2 border">Subjects Taken</th>
                      <th className="px-4 py-2 border">Average Marks</th>
                      <th className="px-4 py-2 border">Highest</th>
                      <th className="px-4 py-2 border">Lowest</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classPerformance.semesterPerformance.map((s) => (
                      <tr key={s.semester}>
                        <td className="px-4 py-2 border">{s.semester}</td>
                        <td className="px-4 py-2 border">{s.subjects_taken}</td>
                        <td className="px-4 py-2 border">{Number(s.average_marks).toFixed(2)}</td>
                        <td className="px-4 py-2 border">{s.highest_marks}</td>
                        <td className="px-4 py-2 border">{s.lowest_marks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-gray-600">No semester performance data available.</p>
            )}
          </div>

          {/* Subject-wise breakdown */}
          <div>
            <h3 className="text-xl font-semibold mb-3">Subject Performance Breakdown</h3>
            {classPerformance.subjectPerformance?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                  <thead>
                    <tr>
                      <th className="px-4 py-2 border">Subject</th>
                      <th className="px-4 py-2 border">Code</th>
                      <th className="px-4 py-2 border">Semester</th>
                      <th className="px-4 py-2 border">Marks</th>
                      <th className="px-4 py-2 border">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classPerformance.subjectPerformance.map((sub, idx) => (
                      <tr key={`${sub.subject_code}-${idx}`}>
                        <td className="px-4 py-2 border">{sub.subject_name || sub.name || '—'}</td>
                        <td className="px-4 py-2 border">{sub.subject_code || sub.code || '—'}</td>
                        <td className="px-4 py-2 border">{sub.semester}</td>
                        <td className="px-4 py-2 border">{sub.total_marks}</td>
                        <td className="px-4 py-2 border">{sub.grade || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-gray-600">No subject performance data available.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;
