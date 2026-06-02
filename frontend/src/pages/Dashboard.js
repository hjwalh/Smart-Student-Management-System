import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { studentService, teacherService, reportService } from '../services/api';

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
      <h1 className="text-3xl font-bold mb-8">Welcome, {user.name}!</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {user.role === 'admin' && (
          <>
            <div className="bg-blue-500 text-white p-6 rounded-lg shadow-lg">
              <h3 className="text-lg font-semibold mb-2">Total Students</h3>
              <p className="text-3xl font-bold">{stats?.total_students || 0}</p>
            </div>
            <div className="bg-green-500 text-white p-6 rounded-lg shadow-lg">
              <h3 className="text-lg font-semibold mb-2">Total Teachers</h3>
              <p className="text-3xl font-bold">{stats?.total_teachers || 0}</p>
            </div>
            <div className="bg-purple-500 text-white p-6 rounded-lg shadow-lg">
              <h3 className="text-lg font-semibold mb-2">Total Subjects</h3>
              <p className="text-3xl font-bold">{stats?.total_subjects || 0}</p>
            </div>
            <div className="bg-orange-500 text-white p-6 rounded-lg shadow-lg">
              <h3 className="text-lg font-semibold mb-2">Avg GPA</h3>
              <p className="text-3xl font-bold">{stats?.average_gpa || 0}</p>
            </div>
          </>
        )}

        {user.role === 'student' && (
          <>
            <div className="bg-blue-500 text-white p-6 rounded-lg shadow-lg">
              <h3 className="text-lg font-semibold mb-2">GPA</h3>
              <p className="text-3xl font-bold">{stats?.gpa || 0}</p>
            </div>
            <div className="bg-green-500 text-white p-6 rounded-lg shadow-lg">
              <h3 className="text-lg font-semibold mb-2">Courses</h3>
              <p className="text-3xl font-bold">{stats?.marks_count || 0}</p>
            </div>
          </>
        )}

        {user.role === 'teacher' && (
          <div className="bg-blue-500 text-white p-6 rounded-lg shadow-lg">
            <h3 className="text-lg font-semibold mb-2">Students</h3>
            <p className="text-3xl font-bold">{stats?.total_students || 0}</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-4">Quick Links</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {user.role === 'admin' && (
            <>
              <a href="/students" className="block p-4 bg-blue-100 rounded-lg hover:bg-blue-200 transition">
                <p className="font-semibold text-blue-800">Manage Students</p>
              </a>
              <a href="/teachers" className="block p-4 bg-green-100 rounded-lg hover:bg-green-200 transition">
                <p className="font-semibold text-green-800">Manage Teachers</p>
              </a>
              <a href="/subjects" className="block p-4 bg-purple-100 rounded-lg hover:bg-purple-200 transition">
                <p className="font-semibold text-purple-800">Manage Subjects</p>
              </a>
              <a href="/reports" className="block p-4 bg-orange-100 rounded-lg hover:bg-orange-200 transition">
                <p className="font-semibold text-orange-800">View Reports</p>
              </a>
            </>
          )}

          {user.role === 'teacher' && (
            <>
              <a href="/attendance" className="block p-4 bg-blue-100 rounded-lg hover:bg-blue-200 transition">
                <p className="font-semibold text-blue-800">Attendance</p>
              </a>
              <a href="/marks" className="block p-4 bg-green-100 rounded-lg hover:bg-green-200 transition">
                <p className="font-semibold text-green-800">Enter Marks</p>
              </a>
              <a href="/attendance" className="block p-4 bg-purple-100 rounded-lg hover:bg-purple-200 transition">
                <p className="font-semibold text-purple-800">My Classes</p>
              </a>
              <a href="/reports" className="block p-4 bg-orange-100 rounded-lg hover:bg-orange-200 transition">
                <p className="font-semibold text-orange-800">Reports</p>
              </a>
            </>
          )}

          {user.role === 'student' && (
            <>
              <a href="/attendance" className="block p-4 bg-blue-100 rounded-lg hover:bg-blue-200 transition">
                <p className="font-semibold text-blue-800">My Attendance</p>
              </a>
              <a href="/marks" className="block p-4 bg-green-100 rounded-lg hover:bg-green-200 transition">
                <p className="font-semibold text-green-800">My Marks</p>
              </a>
              <a href="/profile" className="block p-4 bg-purple-100 rounded-lg hover:bg-purple-200 transition">
                <p className="font-semibold text-purple-800">My Profile</p>
              </a>
              <a href="/report-card" className="block p-4 bg-orange-100 rounded-lg hover:bg-orange-200 transition">
                <p className="font-semibold text-orange-800">Report Card</p>
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
