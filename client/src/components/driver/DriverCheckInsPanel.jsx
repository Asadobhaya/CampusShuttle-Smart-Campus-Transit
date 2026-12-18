import { MapPin, RefreshCw, Users } from 'lucide-react';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';

export default function DriverCheckInsPanel({
  checkInsState,
  assignedRoute,
  onRefresh,
}) {
  if (!assignedRoute) {
    return (
      <StateMessage
        variant="empty"
        title="No Assigned Route"
        message="Waiting passenger counts are scoped strictly to your assigned route."
      />
    );
  }

  if (checkInsState.loading) {
    return <LoadingSkeleton lines={4} />;
  }

  if (checkInsState.error) {
    return (
      <StateMessage
        variant="error"
        title="Unable to load route check-ins"
        message={checkInsState.error}
        onRetry={onRefresh}
      />
    );
  }

  const stops = checkInsState.stops || [];
  const totalWaiting = checkInsState.totalWaiting || 0;

  return (
    <section className="cs-card p-3 p-md-4 h-100" aria-labelledby="driver-checkins-heading">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <div className="d-flex align-items-center gap-2">
            <Users size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="driver-checkins-heading" className="h5 fw-bold mb-0">
              Waiting Students ({totalWaiting})
            </h2>
          </div>
          <p className="small cs-text-muted mb-0 mt-1">
            Active non-expired check-ins for <strong>{assignedRoute.code}</strong> only.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-sm btn-outline-secondary cs-btn-touch"
          onClick={onRefresh}
          aria-label="Refresh waiting check-ins"
        >
          <RefreshCw size={15} aria-hidden="true" />
        </button>
      </div>

      {stops.length === 0 ? (
        <StateMessage
          variant="empty"
          title="No students waiting right now"
          message="Active student check-ins on your assigned route will appear here with per-stop counts."
        />
      ) : (
        <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
          {stops.map((entry) => (
            <li
              key={entry.stop._id}
              className="p-3 rounded border d-flex align-items-center justify-content-between gap-2"
              style={{
                backgroundColor: 'var(--cs-surface-subtle)',
                borderColor: 'var(--cs-border)',
              }}
            >
              <div className="d-flex align-items-center gap-2">
                <MapPin size={16} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                <div>
                  <div className="fw-semibold small">{entry.stop.name}</div>
                  <div className="cs-text-muted" style={{ fontSize: '0.78rem' }}>
                    {entry.stop.sector}
                  </div>
                </div>
              </div>
              <span className="badge rounded-pill text-bg-primary fs-6">
                {entry.waitingCount} waiting
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
