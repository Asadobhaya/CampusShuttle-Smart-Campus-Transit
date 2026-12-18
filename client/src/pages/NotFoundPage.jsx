import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="container py-5">
      <div className="cs-card p-5 text-center mx-auto" style={{ maxWidth: '500px' }}>
        <Compass size={36} style={{ color: 'var(--cs-teal)' }} className="mb-3" aria-hidden="true" />
        <h1 className="h4 fw-bold mb-2">Page Not Found</h1>
        <p className="cs-text-muted mb-4">
          The page you requested does not exist in CampusShuttle.
        </p>
        <Link to="/" className="btn cs-btn-primary cs-btn-touch">
          Return Home
        </Link>
      </div>
    </div>
  );
}
