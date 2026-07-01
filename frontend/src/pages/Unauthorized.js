import React from 'react';

const Unauthorized = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-muted">
      <div className="card-panel max-w-lg text-center">
        <h1 className="text-5xl font-bold text-danger mb-4">403</h1>
        <h2 className="text-2xl font-semibold text-graphite mb-4">Unauthorized Access</h2>
        <p className="text-text-muted mb-6">You do not have permission to access this page.</p>
        <a
          href="/dashboard"
          className="button-primary"
        >
          Go to Dashboard
        </a>
      </div>
    </div>
  );
};

export default Unauthorized;
