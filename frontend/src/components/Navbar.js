import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleLinks = () => {
    if (user?.role === 'admin') {
      return (
        <>
          <Link to="/students" className="hover:bg-blue-700 px-3 py-2 rounded-md">Students</Link>
          <Link to="/teachers" className="hover:bg-blue-700 px-3 py-2 rounded-md">Teachers</Link>
          <Link to="/subjects" className="hover:bg-blue-700 px-3 py-2 rounded-md">Subjects</Link>
          <Link to="/reports" className="hover:bg-blue-700 px-3 py-2 rounded-md">Reports</Link>
          <Link to="/analytics" className="hover:bg-blue-700 px-3 py-2 rounded-md">Analytics</Link>
          <Link to="/announcements" className="hover:bg-blue-700 px-3 py-2 rounded-md">Announcements</Link>
        </>
      );
    }

    if (user?.role === 'teacher') {
      return (
        <>
          <Link to="/attendance" className="hover:bg-blue-700 px-3 py-2 rounded-md">Attendance</Link>
          <Link to="/marks" className="hover:bg-blue-700 px-3 py-2 rounded-md">Marks</Link>
          <Link to="/reports" className="hover:bg-blue-700 px-3 py-2 rounded-md">Reports</Link>
          <Link to="/analytics" className="hover:bg-blue-700 px-3 py-2 rounded-md">Analytics</Link>
          <Link to="/announcements" className="hover:bg-blue-700 px-3 py-2 rounded-md">Announcements</Link>
        </>
      );
    }

    // student
    return (
      <>
        <Link to="/attendance" className="hover:bg-blue-700 px-3 py-2 rounded-md">Attendance</Link>
        <Link to="/marks" className="hover:bg-blue-700 px-3 py-2 rounded-md">Marks</Link>
        <Link to="/profile" className="hover:bg-blue-700 px-3 py-2 rounded-md">Profile</Link>
        <Link to="/reports" className="hover:bg-blue-700 px-3 py-2 rounded-md">Reports</Link>
        <Link to="/analytics" className="hover:bg-blue-700 px-3 py-2 rounded-md">Analytics</Link>
        <Link to="/announcements" className="hover:bg-blue-700 px-3 py-2 rounded-md">Announcements</Link>
      </>
    );
  };

  return (
    <nav className="bg-blue-600 text-white shadow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link to="/dashboard" className="text-2xl font-bold">SSMS</Link>
          </div>

          <div className="hidden md:flex md:items-center md:space-x-6">
            <Link to="/dashboard" className="hover:bg-blue-700 px-3 py-2 rounded-md">Dashboard</Link>
            {roleLinks()}
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-sm">{user?.name}</span>
            <button onClick={handleLogout} className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-md">Logout</button>

            {/* Mobile menu button */}
            <div className="md:hidden">
              <button onClick={() => setIsMenuOpen(!isMenuOpen)} aria-label="Toggle menu" className="text-white p-2 focus:outline-none">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isMenuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile menu panel */}
      {isMenuOpen && (
        <div className="md:hidden bg-blue-600 text-white px-4 py-3">
          <div className="flex flex-col space-y-2">
            <Link to="/dashboard" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Dashboard</Link>
            {user?.role === 'admin' && (
              <>
                <Link to="/students" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Students</Link>
                <Link to="/teachers" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Teachers</Link>
                <Link to="/subjects" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Subjects</Link>
                <Link to="/reports" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Reports</Link>
                <Link to="/analytics" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Analytics</Link>
                <Link to="/announcements" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Announcements</Link>
              </>
            )}

            {user?.role === 'teacher' && (
              <>
                <Link to="/attendance" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Attendance</Link>
                <Link to="/marks" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Marks</Link>
                <Link to="/reports" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Reports</Link>
                <Link to="/analytics" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Analytics</Link>
                <Link to="/announcements" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Announcements</Link>
              </>
            )}

            {user?.role === 'student' && (
              <>
                <Link to="/attendance" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Attendance</Link>
                <Link to="/marks" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Marks</Link>
                <Link to="/profile" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Profile</Link>
                <Link to="/reports" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Reports</Link>
                <Link to="/analytics" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Analytics</Link>
                <Link to="/announcements" onClick={() => setIsMenuOpen(false)} className="px-3 py-2 rounded-md">Announcements</Link>
              </>
            )}

            <button onClick={handleLogout} className="bg-red-600 mt-2 px-4 py-2 rounded-md">Logout</button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
