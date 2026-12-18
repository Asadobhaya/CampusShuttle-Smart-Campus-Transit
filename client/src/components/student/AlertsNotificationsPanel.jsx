import { useMemo, useState } from 'react';
import { AlertTriangle, Bell, Check, CheckCheck, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { transitService } from '../../services/transitService';
import { extractApiError } from '../../services/api';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';
import { formatDateTime, formatTimeAgo } from '../../utils/transitUtils';

export default function AlertsNotificationsPanel({
  alerts = [],
  loadingAlerts,
  errorAlerts,
  onRetryAlerts,
  notificationsState,
  onRefreshNotifications,
}) {
  const [alertStatusFilter, setAlertStatusFilter] = useState('ALL'); // ALL | ACTIVE | RESOLVED
  const [alertSeverityFilter, setAlertSeverityFilter] = useState('ALL');
  const [markingId, setMarkingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  const filteredAlerts = useMemo(
    () =>
      alerts.filter((a) => {
        if (alertStatusFilter !== 'ALL' && a.status !== alertStatusFilter) return false;
        if (alertSeverityFilter !== 'ALL' && a.severity !== alertSeverityFilter) return false;
        return true;
      }),
    [alerts, alertStatusFilter, alertSeverityFilter]
  );

  const handleMarkRead = async (id) => {
    setMarkingId(id);
    try {
      await transitService.markNotificationRead(id);
      await onRefreshNotifications();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not mark notification as read.'));
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await transitService.markAllNotificationsRead();
      toast.success('All notifications marked as read.');
      await onRefreshNotifications();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not mark notifications as read.'));
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="row g-3">
      {/* Delay & Service Alerts */}
      <div className="col-lg-7">
        <section className="cs-card p-3 p-md-4 h-100" aria-labelledby="alerts-heading">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
              <div className="d-flex align-items-center gap-2">
                <AlertTriangle size={20} style={{ color: 'var(--cs-warning)' }} aria-hidden="true" />
                <h2 id="alerts-heading" className="h5 fw-bold mb-0">
                  Delay &amp; Emergency Alerts
                </h2>
              </div>
              <p className="small cs-text-muted mb-0 mt-1">
                Route incidents, diversions, and resolution history updated in real time with REST
                fallback.
              </p>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2 mb-3">
            <select
              aria-label="Filter alerts by status"
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              value={alertStatusFilter}
              onChange={(e) => setAlertStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="RESOLVED">Resolved History</option>
            </select>

            <select
              aria-label="Filter alerts by severity"
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              value={alertSeverityFilter}
              onChange={(e) => setAlertSeverityFilter(e.target.value)}
            >
              <option value="ALL">All Severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="WARNING">Warning</option>
              <option value="INFO">Info</option>
            </select>
          </div>

          {loadingAlerts && <LoadingSkeleton lines={4} />}
          {!loadingAlerts && errorAlerts && (
            <StateMessage
              variant="error"
              title="Unable to load service alerts"
              message={errorAlerts}
              onRetry={onRetryAlerts}
            />
          )}
          {!loadingAlerts && !errorAlerts && filteredAlerts.length === 0 && (
            <StateMessage
              variant="empty"
              title="No matching alerts"
              message="No active or historical alerts match your current filter."
            />
          )}
          {!loadingAlerts && !errorAlerts && filteredAlerts.length > 0 && (
            <div className="d-flex flex-column gap-2">
              {filteredAlerts.map((alert) => (
                <article
                  key={alert._id}
                  className="p-3 rounded border"
                  style={{
                    backgroundColor: 'var(--cs-surface-subtle)',
                    borderColor: 'var(--cs-border)',
                  }}
                >
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <StatusBadge status={alert.severity} />
                      <StatusBadge
                        status={alert.status === 'RESOLVED' ? 'RESOLVED' : 'ACTIVE'}
                        labelOverride={alert.status}
                      />
                      <span className="badge text-bg-secondary">{alert.category}</span>
                    </div>
                    <span className="small cs-text-muted">{formatTimeAgo(alert.createdAt)}</span>
                  </div>

                  <h3 className="h6 fw-bold mb-1 mt-2">{alert.title}</h3>
                  <p className="small mb-2">{alert.message}</p>

                  <div className="small cs-text-muted d-flex flex-wrap gap-3">
                    <span>
                      <strong>Route:</strong> {alert.affectedRoute?.code || 'All Routes'}
                    </span>
                    {alert.affectedShuttle?.busNumber && (
                      <span>
                        <strong>Shuttle:</strong> {alert.affectedShuttle.busNumber}
                      </span>
                    )}
                    {alert.resolvedAt && (
                      <span>
                        <strong>Resolved:</strong> {formatDateTime(alert.resolvedAt)}
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Personal Notifications Inbox */}
      <div className="col-lg-5">
        <section className="cs-card p-3 p-md-4 h-100" aria-labelledby="notifications-heading">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div className="d-flex align-items-center gap-2">
              <Bell size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
              <h2 id="notifications-heading" className="h5 fw-bold mb-0">
                Notifications
              </h2>
              {notificationsState.unreadCount > 0 && (
                <span className="badge rounded-pill text-bg-danger">
                  {notificationsState.unreadCount} unread
                </span>
              )}
            </div>

            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary cs-btn-touch"
                onClick={onRefreshNotifications}
                aria-label="Refresh notifications"
              >
                <RefreshCw size={15} aria-hidden="true" />
              </button>
              {notificationsState.unreadCount > 0 && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary cs-btn-touch px-3"
                  onClick={handleMarkAllRead}
                  disabled={markingAll}
                >
                  <CheckCheck size={15} aria-hidden="true" />
                  <span>{markingAll ? 'Marking...' : 'Mark All Read'}</span>
                </button>
              )}
            </div>
          </div>

          {notificationsState.loading && <LoadingSkeleton lines={4} />}
          {!notificationsState.loading && notificationsState.error && (
            <StateMessage
              variant="error"
              title="Unable to load notifications"
              message={notificationsState.error}
              onRetry={onRefreshNotifications}
            />
          )}
          {!notificationsState.loading &&
            !notificationsState.error &&
            notificationsState.items.length === 0 && (
              <StateMessage
                variant="empty"
                title="Inbox clear"
                message="You have no commute notifications yet."
              />
            )}
          {!notificationsState.loading &&
            !notificationsState.error &&
            notificationsState.items.length > 0 && (
              <ul
                className="list-unstyled mb-0 d-flex flex-column gap-2"
                style={{ maxHeight: '420px', overflowY: 'auto' }}
              >
                {notificationsState.items.map((item) => (
                  <li
                    key={item._id}
                    className="p-3 rounded border"
                    style={{
                      backgroundColor: item.isRead
                        ? 'var(--cs-surface)'
                        : 'var(--cs-info-bg)',
                      borderColor: item.isRead ? 'var(--cs-border)' : 'var(--cs-teal)',
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                      <span className="fw-semibold small">{item.title}</span>
                      {!item.isRead && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary py-1 px-2"
                          disabled={markingId === item._id}
                          onClick={() => handleMarkRead(item._id)}
                          aria-label={`Mark notification "${item.title}" as read`}
                        >
                          <Check size={14} aria-hidden="true" />
                          <span className="ms-1 small">Read</span>
                        </button>
                      )}
                    </div>
                    <p className="small cs-text-muted mb-1">{item.message}</p>
                    <div className="small cs-text-muted">
                      {item.targetRoute?.code ? `${item.targetRoute.code} • ` : ''}
                      {formatTimeAgo(item.createdAt)}
                      {item.isRead ? ' • Read' : ' • Unread'}
                    </div>
                  </li>
                ))}
              </ul>
            )}
        </section>
      </div>
    </div>
  );
}
