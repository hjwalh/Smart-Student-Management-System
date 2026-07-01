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

  const navLink = (to, label) => (
    <Link
      to={to}
      className="px-3 py-2 rounded-md transition duration-200 text-sm font-medium text-surface hover:bg-iron hover:text-celadon"
      onClick={() => setIsMenuOpen(false)}
    >
      {label}
    </Link>
  );

  const roleLinks = () => {
    if (user?.role === 'admin') {
      return (
        <>
          {navLink('/students', 'Students')}
          {navLink('/teachers', 'Teachers')}
          {navLink('/subjects', 'Subjects')}
          {navLink('/reports', 'Reports')}
          {navLink('/analytics', 'Analytics')}
          {navLink('/announcements', 'Announcements')}
        </>
      );
    }

    if (user?.role === 'teacher') {
      return (
        <>
          {navLink('/attendance', 'Attendance')}
          {navLink('/marks', 'Marks')}
          {navLink('/reports', 'Reports')}
          {navLink('/analytics', 'Analytics')}
          {navLink('/announcements', 'Announcements')}
        </>
      );
    }

    return (
      <>
        {navLink('/attendance', 'Attendance')}
        {navLink('/marks', 'Marks')}
        {navLink('/profile', 'Profile')}
        {navLink('/reports', 'Reports')}
        {navLink('/analytics', 'Analytics')}
        {navLink('/announcements', 'Announcements')}
      </>
    );
  };

  return (
    <nav className="bg-graphite text-surface shadow-soft border-b border-surface-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-4">
            <Link to="/dashboard" className="text-2xl font-bold tracking-tight text-surface">
              SSMS
            </Link>
          </div>

          <div className="hidden md:flex md:items-center md:space-x-2">
            {navLink('/dashboard', 'Dashboard')}
            {roleLinks()}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-surface-muted hidden md:inline-block">{user?.name}</span>
            <button
              onClick={handleLogout}
              className="rounded-full bg-danger px-4 py-2 text-sm font-semibold text-surface transition duration-200 hover:bg-[#b24f4f]"
            >
              Logout
            </button>

            <div className="md:hidden">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                aria-label="Toggle menu"
                className="text-surface p-2 rounded-md hover:bg-iron focus:outline-none focus:ring-2 focus:ring-celadon"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d={isMenuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'}
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {isMenuOpen && (
        <div className="md:hidden bg-graphite text-surface px-4 py-3 border-t border-surface-muted">
          <div className="flex flex-col gap-2">
            {navLink('/dashboard', 'Dashboard')}
            {user?.role === 'admin' && (
              <>
                {navLink('/students', 'Students')}
                {navLink('/teachers', 'Teachers')}
                {navLink('/subjects', 'Subjects')}
                {navLink('/reports', 'Reports')}
                {navLink('/analytics', 'Analytics')}
                {navLink('/announcements', 'Announcements')}
              </>
            )}
            {user?.role === 'teacher' && (
              <>
                {navLink('/attendance', 'Attendance')}
                {navLink('/marks', 'Marks')}
                {navLink('/reports', 'Reports')}
                {navLink('/analytics', 'Analytics')}
                {navLink('/announcements', 'Announcements')}
              </>
            )}
            {user?.role === 'student' && (
              <>
                {navLink('/attendance', 'Attendance')}
                {navLink('/marks', 'Marks')}
                {navLink('/profile', 'Profile')}
                {navLink('/reports', 'Reports')}
                {navLink('/analytics', 'Analytics')}
                {navLink('/announcements', 'Announcements')}
              </>
            )}
            <button
              onClick={handleLogout}
              className="mt-2 rounded-full bg-danger px-4 py-2 text-sm font-semibold text-surface transition duration-200 hover:bg-[#b24f4f]"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
