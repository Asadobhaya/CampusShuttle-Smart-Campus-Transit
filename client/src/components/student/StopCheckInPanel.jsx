import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, MapPin, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { transitService } from '../../services/transitService';
import { extractApiError } from '../../services/api';
import ConfirmDialog from '../ui/ConfirmDialog';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';
import {
  formatCountdown,
  formatTimeAgo,
  getRemainingSeconds,
  getRouteOrderedStops,
} from '../../utils/transitUtils';

export default function StopCheckInPanel({
  routes = [],
  selectedRouteId,
  selectedStopId,
  checkInState,
  onRefreshCheckIns,
}) {
  const [routeId, setRouteId] = useState(selectedRouteId || '');
  const [stopId, setStopId] = useState(selectedStopId || '');
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (selectedRouteId) setRouteId(selectedRouteId);
  }, [selectedRouteId]);

  useEffect(() => {
    if (selectedStopId) setStopId(selectedStopId);
  }, [selectedStopId]);

  const activeRoute = useMemo(
    () => routes.find((r) => r._id === routeId) || routes[0] || null,
    [routes, routeId]
  );

  const orderedStops = useMemo(() => getRouteOrderedStops(activeRoute), [activeRoute]);

  useEffect(() => {
    if (orderedStops.length > 0 && !orderedStops.some((s) => s.stop?._id === stopId)) {
      setStopId(orderedStops[0].stop._id);
    }
  }, [orderedStops, stopId]);

  const activeCheckIn = checkInState?.activeCheckIn || null;

  useEffect(() => {
    if (!activeCheckIn?.expiresAt) return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [activeCheckIn]);

  const remainingSeconds = activeCheckIn ? getRemainingSeconds(activeCheckIn.expiresAt, nowMs) : 0;
  const isActuallyActive = Boolean(activeCheckIn && remainingSeconds > 0);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!activeRoute?._id || !stopId) return;
    setFormError('');
    setSubmitting(true);
    try {
      const res = await transitService.createCheckIn({
        routeId: activeRoute._id,
        stopId,
      });
      toast.success(res.message || 'Checked in at stop for 20 minutes.');
      await onRefreshCheckIns();
    } catch (err) {
      const msg = extractApiError(err, 'Unable to create check-in.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!activeCheckIn?._id) return;
    setCancelling(true);
    try {
      await transitService.cancelCheckIn(activeCheckIn._id);
      toast.success('Waiting check-in cancelled.');
      setConfirmCancelOpen(false);
      await onRefreshCheckIns();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not cancel check-in.'));
    } finally {
      setCancelling(false);
    }
  };

  if (checkInState.loading) {
    return <LoadingSkeleton lines={5} height="1.25rem" />;
  }

  if (checkInState.error) {
    return (
      <StateMessage
        variant="error"
        title="Unable to load stop check-ins"
        message={checkInState.error}
        onRetry={onRefreshCheckIns}
      />
    );
  }

  return (
    <section className="cs-card p-3 p-md-4" aria-labelledby="checkin-heading">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <div className="d-flex align-items-center gap-2">
            <MapPin size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="checkin-heading" className="h5 fw-bold mb-0">
              Waiting-at-Stop Check-In
            </h2>
          </div>
          <p className="small cs-text-muted mb-0 mt-1">
            Let your route driver see waiting demand at a stop. Check-ins automatically expire after
            20 minutes and allow one active check-in at a time.
          </p>
        </div>
      </div>

      <div className="row g-4">
        {/* Active Check-In Status or New Check-In Form */}
        <div className="col-lg-6">
          {isActuallyActive ? (
            <div
              className="p-3 p-md-4 rounded border h-100 d-flex flex-column justify-content-between gap-3"
              style={{
                backgroundColor: 'var(--cs-success-bg)',
                borderColor: 'var(--cs-success)',
              }}
              aria-live="polite"
            >
              <div>
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                  <StatusBadge status="ACTIVE" labelOverride="Waiting at Stop" />
                  <span className="fw-bold small d-inline-flex align-items-center gap-1">
                    <Clock size={15} aria-hidden="true" />
                    Expires in {formatCountdown(remainingSeconds)}
                  </span>
                </div>
                <h3 className="h5 fw-bold mb-1">{activeCheckIn.stop?.name}</h3>
                <p className="small mb-0">
                  Route: <strong>{activeCheckIn.route?.name}</strong> ({activeCheckIn.route?.code})
                </p>
                <p className="small cs-text-muted mt-1 mb-0">
                  Checked in {formatTimeAgo(activeCheckIn.createdAt)}. Duplicate check-ins are
                  blocked until you cancel or this check-in expires.
                </p>
              </div>

              <div>
                <button
                  type="button"
                  className="btn btn-outline-danger cs-btn-touch px-4"
                  onClick={() => setConfirmCancelOpen(true)}
                >
                  <XCircle size={18} aria-hidden="true" />
                  <span>Cancel Check-In</span>
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleCreate}
              className="p-3 rounded border h-100"
              style={{ borderColor: 'var(--cs-border)' }}
            >
              <h3 className="h6 fw-bold mb-3">Check In at Your Stop</h3>

              {formError && (
                <div className="alert alert-danger py-2 small mb-3" role="alert">
                  {formError}
                </div>
              )}

              <div className="mb-3">
                <label htmlFor="checkin-route" className="form-label small fw-semibold">
                  Corridor Route
                </label>
                <select
                  id="checkin-route"
                  className="form-select"
                  value={activeRoute?._id || ''}
                  onChange={(e) => setRouteId(e.target.value)}
                >
                  {routes.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.code} — {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-3">
                <label htmlFor="checkin-stop" className="form-label small fw-semibold">
                  Stop Location
                </label>
                <select
                  id="checkin-stop"
                  className="form-select"
                  value={stopId}
                  onChange={(e) => setStopId(e.target.value)}
                  disabled={orderedStops.length === 0}
                >
                  {orderedStops.map((entry) => (
                    <option key={entry.stop._id} value={entry.stop._id}>
                      {entry.sequence}. {entry.stop.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="btn cs-btn-primary cs-btn-touch w-100"
                disabled={submitting || !activeRoute || !stopId}
              >
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>{submitting ? 'Checking In...' : 'Confirm Waiting Check-In (20 min)'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Recent Check-In History */}
        <div className="col-lg-6">
          <h3 className="h6 fw-bold mb-2">
            Recent Check-In History ({checkInState.history?.length || 0})
          </h3>
          {!checkInState.history || checkInState.history.length === 0 ? (
            <StateMessage
              variant="empty"
              title="No check-in history yet"
              message="When you check in at a stop, your 20-minute waiting record will appear here."
            />
          ) : (
            <ul
              className="list-unstyled mb-0 d-flex flex-column gap-2"
              style={{ maxHeight: '280px', overflowY: 'auto' }}
            >
              {checkInState.history.map((item) => (
                <li
                  key={item._id}
                  className="p-2 px-3 rounded border small d-flex flex-wrap align-items-center justify-content-between gap-2"
                  style={{ borderColor: 'var(--cs-border)' }}
                >
                  <div>
                    <div className="fw-semibold">{item.stop?.name || 'Stop'}</div>
                    <div className="cs-text-muted">
                      {item.route?.code || 'Route'} • {formatTimeAgo(item.createdAt)}
                    </div>
                  </div>
                  <StatusBadge
                    status={
                      item.state === 'WAITING'
                        ? 'ACTIVE'
                        : item.state === 'CANCELLED'
                        ? 'WARNING'
                        : 'IDLE'
                    }
                    labelOverride={item.state}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancelOpen}
        title="Cancel Waiting Check-In?"
        message={`Remove your active waiting check-in at ${
          activeCheckIn?.stop?.name || 'this stop'
        }?`}
        confirmLabel="Yes, Cancel Check-In"
        cancelLabel="Keep Waiting"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </section>
  );
}
