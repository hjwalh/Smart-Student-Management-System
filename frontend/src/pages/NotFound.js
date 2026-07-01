import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#eef5ec] px-4 py-8">
      <div className="login-card text-center">
        <h1 className="text-6xl font-extrabold text-graphite mb-4">404</h1>
        <h2 className="text-2xl font-semibold text-text-secondary mb-3">Page Not Found</h2>
        <p className="text-text-muted mb-6">The page you are looking for does not exist or has been moved.</p>
        <Link to="/dashboard" className="button-primary px-6 py-3 inline-block">
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
