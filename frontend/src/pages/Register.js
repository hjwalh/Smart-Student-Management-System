import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { register } = useAuth();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await register(formData.email, formData.password, formData.name, formData.role);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#edf8ef] via-[#e6f0e4] to-[#dae8d8] flex items-center justify-center px-4 py-8">
      <div className="login-card">
        <h1 className="text-3xl font-bold text-graphite text-center mb-2">Join SSMS</h1>
        <p className="text-center text-text-secondary mb-8">
          Create a student account for quick access to your academic dashboard.
        </p>

        {error && (
          <div className="alert-danger mb-6">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="form-field">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="input-base"
              placeholder="Enter your full name"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="input-base"
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="input-base"
              placeholder="Choose a secure password"
              required
            />
          </div>

          <input type="hidden" name="role" value="student" />
          <div className="text-sm text-text-muted">
            Student accounts are created through self-registration. Teacher and admin accounts must be created by an administrator.
          </div>

          <button type="submit" disabled={loading} className="button-primary w-full">
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <p className="text-center text-text-muted mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-fern font-semibold hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
