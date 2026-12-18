import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { transitService } from '../../services/transitService';
import { extractApiError } from '../../services/api';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';
import { formatTimeAgo } from '../../utils/transitUtils';

const CATEGORIES = ['TRAFFIC', 'BREAKDOWN', 'DIVERSION', 'WEATHER', 'GENERAL'];
const SEVERITIES = ['INFO', 'WARNING', 'CRITICAL'];

export default function DriverIncidentsPanel({
  currentUser,
  assignedRoute,
  assignedShuttle,
  alerts = [],
  loading,
  error,
  onRetry,
  onAlertChanged,
}) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('TRAFFIC');
  const [severity, setSeverity] = useState('WARNING');
  const [submitting, setSubmitting] = useState(false);
  const [resolvingId, setResolvingId] = useState(null);
  const [formError, setFormError] = useState('');

  const relevantAlerts = useMemo(
    () =>
      alerts.filter(
        (a) =>
          !a.affectedRoute ||
          (assignedRoute && a.affectedRoute?._id === assignedRoute._id) ||
          a.reportedBy?._id === currentUser?._id
      ),
    [alerts, assignedRoute, currentUser]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (title.trim().length < 3 || message.trim().length < 5) {
      setFormError('Please provide a title (3+ chars) and message (5+ chars).');
      return;
    }
    setSubmitting(true);
    try {
      await transitService.createAlert({
        title: title.trim(),
        message: message.trim(),
        category,
        severity,
        affectedRoute: assignedRoute?._id || undefined,
        affectedShuttle: assignedShuttle?._id || undefined,
      });
      toast.success('Incident alert published for your assigned route.');
      setTitle('');
      setMessage('');
      await onAlertChanged();
    } catch (err) {
      const msg = extractApiError(err, 'Unable to publish incident alert.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolve = async (alertId) => {
    setResolvingId(alertId);
    try {
      await transitService.resolveAlert(alertId);
      toast.success('Alert marked as resolved.');
      await onAlertChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not resolve alert.'));
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <section className="cs-card p-3 p-md-4" aria-labelledby="driver-incidents-heading">
      <div className="d-flex align-items-center gap-2 mb-1">
        <AlertTriangle size={20} style={{ color: 'var(--cs-warning)' }} aria-hidden="true" />
        <h2 id="driver-incidents-heading" className="h5 fw-bold mb-0">
          Report Delay / Incident &amp; Route Alerts
        </h2>
      </div>
      <p className="small cs-text-muted mb-3">
        Drivers can report and resolve incidents scoped strictly to their assigned route and
        shuttle.
      </p>

      <div className="row g-4">
        {/* Report Form */}
        <div className="col-lg-5">
          <form
            onSubmit={handleSubmit}
            className="p-3 rounded border"
            style={{ borderColor: 'var(--cs-border)' }}
          >
            <h3 className="h6 fw-bold mb-3">New Route Incident Report</h3>

            {formError && (
              <div className="alert alert-danger py-2 small mb-3" role="alert">
                {formError}
              </div>
            )}

            <div className="row g-2 mb-2">
              <div className="col-6">
                <label htmlFor="drv-alert-cat" className="form-label small fw-semibold mb-1">
                  Category
                </label>
                <select
                  id="drv-alert-cat"
                  className="form-select form-select-sm"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-6">
                <label htmlFor="drv-alert-sev" className="form-label small fw-semibold mb-1">
                  Severity
                </label>
                <select
                  id="drv-alert-sev"
                  className="form-select form-select-sm"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                >
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-2">
              <label htmlFor="drv-alert-title" className="form-label small fw-semibold mb-1">
                Title
              </label>
              <input
                id="drv-alert-title"
                type="text"
                className="form-control"
                maxLength={140}
                placeholder="e.g., Traffic jam near Koral Chowk"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="mb-3">
              <label htmlFor="drv-alert-msg" className="form-label small fw-semibold mb-1">
                Details for Students
              </label>
              <textarea
                id="drv-alert-msg"
                className="form-control"
                rows={3}
                maxLength={600}
                placeholder="Describe expected delay or diversion..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn cs-btn-primary cs-btn-touch w-100"
              disabled={submitting}
            >
              <Send size={16} aria-hidden="true" />
              <span>{submitting ? 'Publishing...' : 'Publish Incident Alert'}</span>
            </button>
          </form>
        </div>

        {/* Incident History & Relevant Alerts */}
        <div className="col-lg-7">
          <h3 className="h6 fw-bold mb-2">
            Relevant Alerts &amp; Incident History ({relevantAlerts.length})
          </h3>

          {loading && <LoadingSkeleton lines={4} />}
          {!loading && error && (
            <StateMessage
              variant="error"
              title="Unable to load alerts"
              message={error}
              onRetry={onRetry}
            />
          )}
          {!loading && !error && relevantAlerts.length === 0 && (
            <StateMessage
              variant="empty"
              title="No route incidents"
              message="No active or historical alerts for your route."
            />
          )}
          {!loading && !error && relevantAlerts.length > 0 && (
            <div className="d-flex flex-column gap-2" style={{ maxHeight: '360px', overflowY: 'auto' }}>
              {relevantAlerts.map((alert) => {
                const canResolve =
                  alert.status === 'ACTIVE' &&
                  (currentUser?.role === 'ADMIN' ||
                    alert.reportedBy?._id === currentUser?._id);
                return (
                  <article
                    key={alert._id}
                    className="p-3 rounded border"
                    style={{
                      backgroundColor: 'var(--cs-surface-subtle)',
                      borderColor: 'var(--cs-border)',
                    }}
                  >
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                      <div className="d-flex flex-wrap gap-2">
                        <StatusBadge status={alert.severity} />
                        <StatusBadge
                          status={alert.status === 'RESOLVED' ? 'RESOLVED' : 'ACTIVE'}
                          labelOverride={alert.status}
                        />
                        <span className="badge text-bg-secondary">{alert.category}</span>
                      </div>
                      <span className="small cs-text-muted">{formatTimeAgo(alert.createdAt)}</span>
                    </div>

                    <h4 className="h6 fw-bold mb-1 mt-2">{alert.title}</h4>
                    <p className="small mb-2">{alert.message}</p>

                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 small cs-text-muted">
                      <span>
                        Reported by {alert.reportedBy?.name || 'System'} (
                        {alert.affectedRoute?.code || 'General'})
                      </span>
                      {canResolve && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-success"
                          disabled={resolvingId === alert._id}
                          onClick={() => handleResolve(alert._id)}
                        >
                          <CheckCircle2 size={14} aria-hidden="true" />
                          <span className="ms-1">
                            {resolvingId === alert._id ? 'Resolving...' : 'Mark Resolved'}
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
