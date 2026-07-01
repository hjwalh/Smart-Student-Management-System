import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { studentService, reportService } from '../services/api';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        if (user.role === 'admin') {
          const report = await reportService.getInstitutionReport();
          setStats(report.data.institution_statistics);
        } else if (user.role === 'student') {
          const report = await reportService.getStudentReport(user.id);
          setStats(report.data.academic_performance);
        } else if (user.role === 'teacher') {
          const students = await studentService.getAll();
          setStats({ total_students: students.data.length });
        }
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user]);

  if (loading) {
    return <div className="p-8">Loading dashboard...</div>;
  }

  return (
    <div className="p-8">
      <header className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user.name}!</h1>
          <p className="page-description">
            Your learning dashboard brings student performance, attendance, and reports together in one polished workspace.
          </p>
        </div>
      </header>

      <div className="card-grid mb-8">
        {user.role === 'admin' && (
          <>
            <div className="card-summary">
              <h3>Total Students</h3>
              <p>{stats?.total_students || 0}</p>
            </div>
            <div className="card-summary">
              <h3>Total Teachers</h3>
              <p>{stats?.total_teachers || 0}</p>
            </div>
            <div className="card-summary">
              <h3>Total Subjects</h3>
              <p>{stats?.total_subjects || 0}</p>
            </div>
            <div className="card-summary">
              <h3>Avg GPA</h3>
              <p>{stats?.average_gpa || 0}</p>
            </div>
          </>
        )}

        {user.role === 'student' && (
          <>
            <div className="card-summary">
              <h3>GPA</h3>
              <p>{stats?.gpa || 0}</p>
            </div>
            <div className="card-summary">
              <h3>Courses</h3>
              <p>{stats?.marks_count || 0}</p>
            </div>
          </>
        )}

        {user.role === 'teacher' && (
          <div className="card-summary">
            <h3>Students</h3>
            <p>{stats?.total_students || 0}</p>
          </div>
        )}
      </div>

      <section className="card-panel">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
          <div>
            <h2 className="text-2xl font-semibold">Quick Links</h2>
            <p className="text-text-secondary mt-1">Jump into the sections you use most.</p>
          </div>
        </div>

        <div className="section-grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {user.role === 'admin' && (
            <>
              <Link to="/students" className="block card-panel transition hover:-translate-y-0.5 hover:shadow-strong">
                <p className="text-sm font-semibold text-fern">Manage Students</p>
              </Link>
              <Link to="/teachers" className="block card-panel transition hover:-translate-y-0.5 hover:shadow-strong">
                <p className="text-sm font-semibold text-fern">Manage Teachers</p>
              </Link>
              <Link to="/subjects" className="block card-panel transition hover:-translate-y-0.5 hover:shadow-strong">
                <p className="text-sm font-semibold text-fern">Manage Subjects</p>
              </Link>
              <Link to="/reports" className="block card-panel transition hover:-translate-y-0.5 hover:shadow-strong">
                <p className="text-sm font-semibold text-fern">View Reports</p>
              </Link>
            </>
          )}

          {user.role === 'teacher' && (
            <>
              <Link to="/attendance" className="block card-panel transition hover:-translate-y-0.5 hover:shadow-strong">
                <p className="text-sm font-semibold text-fern">Attendance</p>
              </Link>
              <Link to="/marks" className="block card-panel transition hover:-translate-y-0.5 hover:shadow-strong">
                <p className="text-sm font-semibold text-fern">Enter Marks</p>
              </Link>
              <Link to="/attendance" className="block card-panel transition hover:-translate-y-0.5 hover:shadow-strong">
                <p className="text-sm font-semibold text-fern">My Classes</p>
              </Link>
              <Link to="/reports" className="block card-panel transition hover:-translate-y-0.5 hover:shadow-strong">
                <p className="text-sm font-semibold text-fern">Reports</p>
              </Link>
            </>
          )}

          {user.role === 'student' && (
            <>
              <Link to="/attendance" className="block card-panel transition hover:-translate-y-0.5 hover:shadow-strong">
                <p className="text-sm font-semibold text-fern">My Attendance</p>
              </Link>
              <Link to="/marks" className="block card-panel transition hover:-translate-y-0.5 hover:shadow-strong">
                <p className="text-sm font-semibold text-fern">My Marks</p>
              </Link>
              <Link to="/profile" className="block card-panel transition hover:-translate-y-0.5 hover:shadow-strong">
                <p className="text-sm font-semibold text-fern">My Profile</p>
              </Link>
              <Link to="/reports" className="block card-panel transition hover:-translate-y-0.5 hover:shadow-strong">
                <p className="text-sm font-semibold text-fern">Report Card</p>
              </Link>
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
