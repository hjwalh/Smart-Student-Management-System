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
      <header className="page-header mb-8">
        <div>
          <h1 className="page-title">Analytics & Insights</h1>
          <p className="page-description">Monitor trends and identify classroom opportunities with clear visual reporting.</p>
        </div>
      </header>

      {error && <div className="alert-danger mb-6">{error}</div>}

      {user.role === 'admin' && stats && (
        <div className="card-grid mb-8">
          <div className="card-summary">
            <h3>Students</h3>
            <p>{stats.users.total_students}</p>
          </div>
          <div className="card-summary">
            <h3>Teachers</h3>
            <p>{stats.users.total_teachers}</p>
          </div>
          <div className="card-summary">
            <h3>Subjects</h3>
            <p>{stats.subjects.total_subjects}</p>
          </div>
          <div className="card-summary">
            <h3>Attendance %</h3>
            <p>{(Number(stats?.attendance?.attendance_percentage ?? 0)).toFixed(2)}%</p>
          </div>
        </div>
      )}

      <div className="card-panel chart-card mb-8">
        <h2 className="text-2xl font-semibold mb-4">Attendance Trends (Last 30 days)</h2>
        {trendData?.length > 0 ? (
          <Line data={chartData} options={{ responsive: true, plugins: { legend: { position: 'bottom' } } }} />
        ) : (
          <p className="text-text-muted">No attendance trend data available.</p>
        )}
      </div>

      {user.role === 'teacher' && (
        <div className="card-panel mb-8">
          <h2 className="text-2xl font-semibold mb-4">Class Performance</h2>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4 mb-6">
            <input
              type="text"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              placeholder="Class ID"
              className="input-base"
            />
            <button onClick={loadClassPerformance} className="button-primary self-end">
              Load Class
            </button>
          </div>
          {classPerformance && (
            <div className="card-grid">
              <div className="card-summary">
                <h3>Average Marks</h3>
                <p>{classPerformance.marksDistribution?.average_marks || 'N/A'}</p>
              </div>
              <div className="card-summary">
                <h3>Highest Marks</h3>
                <p>{classPerformance.marksDistribution?.highest_marks || 'N/A'}</p>
              </div>
              <div className="card-summary">
                <h3>Lowest Marks</h3>
                <p>{classPerformance.marksDistribution?.lowest_marks || 'N/A'}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {user.role === 'student' && classPerformance && (
        <div className="card-panel mb-8">
          <h2 className="text-2xl font-semibold mb-4">Your Performance Summary</h2>

          <div className="card-grid mb-6">
            <div className="card-summary">
              <h3>Attendance %</h3>
              <p>{classPerformance.attendance?.attendance_percentage ?? 'N/A'}%</p>
            </div>
            <div className="card-summary">
              <h3>Days Present</h3>
              <p>{classPerformance.attendance?.present_days ?? 'N/A'}</p>
            </div>
            <div className="card-summary">
              <h3>Total Records</h3>
              <p>{classPerformance.attendance?.total_days ?? 'N/A'}</p>
            </div>
          </div>

          <div className="section-grid mb-6">
            <div className="card-panel">
              <h3 className="text-lg font-semibold mb-3">Semester-wise Performance</h3>
              {classPerformance.semesterPerformance?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="table-card">
                    <thead>
                      <tr>
                        <th>Semester</th>
                        <th>Subjects Taken</th>
                        <th>Average Marks</th>
                        <th>Highest</th>
                        <th>Lowest</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classPerformance.semesterPerformance.map((s) => (
                        <tr key={s.semester}>
                          <td>{s.semester}</td>
                          <td>{s.subjects_taken}</td>
                          <td>{Number(s.average_marks).toFixed(2)}</td>
                          <td>{s.highest_marks}</td>
                          <td>{s.lowest_marks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-text-muted">No semester performance data available.</p>
              )}
            </div>

            <div className="card-panel">
              <h3 className="text-lg font-semibold mb-3">Subject Performance Breakdown</h3>
              {classPerformance.subjectPerformance?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="table-card">
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Code</th>
                        <th>Semester</th>
                        <th>Marks</th>
                        <th>Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classPerformance.subjectPerformance.map((sub, idx) => (
                        <tr key={`${sub.subject_code}-${idx}`}>
                          <td>{sub.subject_name || sub.name || '—'}</td>
                          <td>{sub.subject_code || sub.code || '—'}</td>
                          <td>{sub.semester}</td>
                          <td>{sub.total_marks}</td>
                          <td>{sub.grade || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-text-muted">No subject performance data available.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;
