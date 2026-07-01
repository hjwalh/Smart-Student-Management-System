import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Teachers from './pages/Teachers';
import Subjects from './pages/Subjects';
import Attendance from './pages/Attendance';
import Marks from './pages/Marks';
import Reports from './pages/Reports';
import Announcements from './pages/Announcements';
import Analytics from './pages/Analytics';
import Profile from './pages/Profile';
import Unauthorized from './pages/Unauthorized';
import NotFound from './pages/NotFound';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <div className="app-shell">
                  <Navbar />
                  <main className="page-shell">
                    <Routes>
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route
                        path="/students"
                        element={
                          <ProtectedRoute requiredRole={['admin', 'teacher']}>
                            <Students />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/teachers"
                        element={
                          <ProtectedRoute requiredRole={['admin']}>
                            <Teachers />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/subjects"
                        element={
                          <ProtectedRoute requiredRole={['admin']}>
                            <Subjects />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/attendance"
                        element={
                          <ProtectedRoute requiredRole={['admin', 'teacher', 'student']}>
                            <Attendance />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/marks"
                        element={
                          <ProtectedRoute requiredRole={['admin', 'teacher', 'student']}>
                            <Marks />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/reports"
                        element={
                          <ProtectedRoute requiredRole={['admin', 'teacher', 'student']}>
                            <Reports />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/announcements"
                        element={
                          <ProtectedRoute requiredRole={['admin', 'teacher', 'student']}>
                            <Announcements />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/analytics"
                        element={
                          <ProtectedRoute requiredRole={['admin', 'teacher', 'student']}>
                            <Analytics />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/profile"
                        element={
                          <ProtectedRoute requiredRole={['admin', 'teacher', 'student']}>
                            <Profile />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="*" element={<NotFound />} />
                      <Route path="/" element={<Navigate to="/dashboard" />} />
                    </Routes>
                  </main>
                </div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
