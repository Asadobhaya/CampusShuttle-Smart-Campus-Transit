import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import LoadingSkeleton from './LoadingSkeleton';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container py-5">
        <LoadingSkeleton lines={4} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="container py-5">
        <div className="cs-card p-4 p-md-5 text-center mx-auto" style={{ maxWidth: '520px' }}>
          <ShieldAlert size={36} style={{ color: 'var(--cs-danger)' }} className="mb-3" aria-hidden="true" />
          <h1 className="h4 fw-bold mb-2">Access Restricted</h1>
          <p className="cs-text-muted mb-4">
            Your account role (<strong>{user.role}</strong>) does not have permission to view this page.
          </p>
          <Link to={getRoleHomePath(user.role)} className="btn cs-btn-primary cs-btn-touch">
            Return to Your Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
