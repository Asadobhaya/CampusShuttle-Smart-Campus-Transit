import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, History, Send, ShieldCheck, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { transitService } from '../../services/transitService';
import { extractApiError } from '../../services/api';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';
import OccupancyGauge from './OccupancyGauge';
import { formatTimeAgo, getOccupancySourceLabel } from '../../utils/transitUtils';

const OCCUPANCY_OPTIONS = [
  { value: 'EMPTY', label: 'Empty / Seats Open', Icon: CheckCircle2 },
  { value: 'MODERATE', label: 'Moderate', Icon: Users },
  { value: 'FULL', label: 'Full / Standing', Icon: AlertCircle },
];

export default function SeatAlertPanel({
  shuttles = [],
  selectedRouteId,
  loadingShuttles,
  errorShuttles,
  onRetryShuttles,
  onOccupancyUpdated,
  refreshTrigger = 0,
}) {
  const defaultShuttle = useMemo(() => {
    const onRoute = shuttles.find(
      (s) => s.assignedRoute?._id === selectedRouteId || s.assignedRoute === selectedRouteId
    );
    return onRoute || shuttles[0] || null;
  }, [shuttles, selectedRouteId]);

  const [selectedShuttleId, setSelectedShuttleId] = useState('');
  const activeShuttleId = selectedShuttleId || defaultShuttle?._id || '';

  const [historyState, setHistoryState] = useState({
    loading: false,
    error: null,
    data: null,
  });

  const [reportLevel, setReportLevel] = useState('MODERATE');
  const [reportNote, setReportNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (defaultShuttle?._id && !shuttles.some((s) => s._id === selectedShuttleId)) {
      setSelectedShuttleId(defaultShuttle._id);
    }
  }, [defaultShuttle, shuttles, selectedShuttleId]);

  const loadHistory = useCallback(async (shuttleId) => {
    if (!shuttleId) return;
    setHistoryState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await transitService.getShuttleOccupancyHistory(shuttleId);
      setHistoryState({ loading: false, error: null, data: res });
    } catch (err) {
      setHistoryState({
        loading: false,
        error: extractApiError(err, 'Unable to load occupancy history.'),
        data: null,
      });
    }
  }, []);

  useEffect(() => {
    if (activeShuttleId) {
      loadHistory(activeShuttleId);
    }
  }, [activeShuttleId, loadHistory, refreshTrigger]);

  const selectedShuttle = useMemo(
    () => shuttles.find((s) => s._id === activeShuttleId) || defaultShuttle,
    [shuttles, activeShuttleId, defaultShuttle]
  );

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!selectedShuttle?._id) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await transitService.submitOccupancyReport({
        shuttleId: selectedShuttle._id,
        occupancy: reportLevel,
        note: reportNote.trim() || undefined,
      });
      toast.success(res.message || 'Unverified student Seat Alert submitted.');
      setReportNote('');
      await loadHistory(selectedShuttle._id);
      if (onOccupancyUpdated) onOccupancyUpdated();
    } catch (err) {
      const msg = extractApiError(err, 'Could not submit Seat Alert report.');
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingShuttles) {
    return <LoadingSkeleton lines={6} height="1.25rem" />;
  }

  if (errorShuttles) {
    return (
      <StateMessage
        variant="error"
        title="Unable to load shuttle Seat Alert data"
        message={errorShuttles}
        onRetry={onRetryShuttles}
      />
    );
  }

  if (!selectedShuttle) {
    return (
      <StateMessage
        variant="empty"
        title="No shuttles configured"
        message="Ask an administrator to register shuttles for CampusShuttle corridors."
      />
    );
  }

  const officialShuttle = historyState.data?.shuttle || selectedShuttle;
  const latestStudentReport = historyState.data?.latestStudentReport;
  const history = historyState.data?.history || [];

  return (
    <section className="cs-card p-3 p-md-4" aria-labelledby="seat-alert-heading">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <div className="d-flex align-items-center gap-2">
            <Users size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="seat-alert-heading" className="h5 fw-bold mb-0">
              Seat Alert — Occupancy &amp; Student Reports
            </h2>
          </div>
          <p className="small cs-text-muted mb-0 mt-1">
            Official driver-confirmed capacity is separated from unverified student crowd reports.
          </p>
        </div>

        <div style={{ minWidth: '220px' }}>
          <label htmlFor="seat-shuttle-select" className="visually-hidden">
            Select Shuttle
          </label>
          <select
            id="seat-shuttle-select"
            className="form-select"
            value={activeShuttleId}
            onChange={(e) => setSelectedShuttleId(e.target.value)}
          >
            {shuttles.map((s) => (
              <option key={s._id} value={s._id}>
                {s.busNumber} ({s.assignedRoute?.code || 'Unassigned'})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="row g-4">
        {/* Official Driver Occupancy & Unverified Student Latest */}
        <div className="col-lg-5">
          <div
            className="p-3 rounded border h-100 d-flex flex-column justify-content-between gap-3"
            style={{
              backgroundColor: 'var(--cs-surface-subtle)',
              borderColor: 'var(--cs-border)',
            }}
          >
            <div>
              <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                <span className="small fw-bold d-inline-flex align-items-center gap-1">
                  <ShieldCheck size={16} style={{ color: 'var(--cs-success)' }} aria-hidden="true" />
                  Official Shuttle Status
                </span>
                <span className="small cs-text-muted">{selectedShuttle.busNumber}</span>
              </div>

              <OccupancyGauge occupancy={officialShuttle.occupancy} />

              <div className="mt-3 pt-2 border-top small" style={{ borderColor: 'var(--cs-border)' }}>
                <div>
                  <strong>Source:</strong> {getOccupancySourceLabel(officialShuttle.occupancySource)}
                </div>
                <div className="cs-text-muted">
                  <strong>Updated:</strong> {formatTimeAgo(officialShuttle.occupancyUpdatedAt)}
                </div>
              </div>
            </div>

            <div className="p-2 px-3 rounded border" style={{ backgroundColor: 'var(--cs-surface)', borderColor: 'var(--cs-border)' }}>
              <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                <span className="small fw-semibold">Latest Student Report</span>
                <span className="badge text-bg-secondary">Unverified</span>
              </div>
              {latestStudentReport ? (
                <div className="small">
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <StatusBadge status={latestStudentReport.occupancy} />
                    <span className="cs-text-muted">
                      {formatTimeAgo(latestStudentReport.createdAt)}
                    </span>
                  </div>
                  {latestStudentReport.note && (
                    <div className="cs-text-muted">{latestStudentReport.note}</div>
                  )}
                </div>
              ) : (
                <div className="small cs-text-muted">
                  No unverified student reports submitted for this shuttle yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Submit Student Report + History */}
        <div className="col-lg-7 d-flex flex-column gap-3">
          <form
            onSubmit={handleSubmitReport}
            className="p-3 rounded border"
            style={{ borderColor: 'var(--cs-border)' }}
          >
            <h3 className="h6 fw-bold mb-1">Submit Unverified Student Seat Report</h3>
            <p className="small cs-text-muted mb-3">
              Student reports help peers gauge crowding but <strong>never overwrite</strong>{' '}
              driver-confirmed occupancy. Rate-limited to once every few minutes per shuttle.
            </p>

            {submitError && (
              <div className="alert alert-danger py-2 small mb-3" role="alert">
                {submitError}
              </div>
            )}

            <div className="row g-2 mb-3" role="group" aria-label="Select observed occupancy">
              {OCCUPANCY_OPTIONS.map(({ value, label, Icon }) => {
                const active = reportLevel === value;
                return (
                  <div key={value} className="col-sm-4">
                    <button
                      type="button"
                      className={`btn w-100 cs-btn-touch ${
                        active ? 'cs-btn-primary' : 'btn-outline-secondary'
                      }`}
                      onClick={() => setReportLevel(value)}
                      aria-pressed={active}
                    >
                      <Icon size={16} aria-hidden="true" />
                      <span className="small">{label}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mb-3">
              <label htmlFor="seat-report-note" className="form-label small fw-semibold">
                Optional Note (max 200 characters)
              </label>
              <input
                id="seat-report-note"
                type="text"
                className="form-control"
                maxLength={200}
                placeholder="e.g., Standing room near Faizabad pickup"
                value={reportNote}
                onChange={(e) => setReportNote(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn cs-btn-primary cs-btn-touch px-4"
              disabled={submitting}
            >
              <Send size={16} aria-hidden="true" />
              <span>{submitting ? 'Submitting...' : 'Submit Student Report'}</span>
            </button>
          </form>

          {/* Occupancy History */}
          <div>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <h3 className="h6 fw-bold mb-0 d-inline-flex align-items-center gap-2">
                <History size={16} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                <span>Recent Occupancy Log ({history.length})</span>
              </h3>
            </div>

            {historyState.loading && <LoadingSkeleton lines={3} />}
            {!historyState.loading && historyState.error && (
              <StateMessage
                variant="error"
                title="Could not load occupancy history"
                message={historyState.error}
                onRetry={() => loadHistory(selectedShuttle._id)}
              />
            )}
            {!historyState.loading && !historyState.error && history.length === 0 && (
              <p className="small cs-text-muted mb-0">No occupancy reports logged yet.</p>
            )}
            {!historyState.loading && !historyState.error && history.length > 0 && (
              <ul className="list-unstyled mb-0 d-flex flex-column gap-2" style={{ maxHeight: '220px', overflowY: 'auto' }}>
                {history.slice(0, 8).map((entry) => (
                  <li
                    key={entry._id}
                    className="p-2 px-3 rounded border small d-flex flex-wrap align-items-center justify-content-between gap-2"
                    style={{ borderColor: 'var(--cs-border)' }}
                  >
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <StatusBadge status={entry.occupancy} />
                      <span
                        className={`badge ${
                          entry.isOfficial ? 'text-bg-success' : 'text-bg-secondary'
                        }`}
                      >
                        {entry.isOfficial ? 'Official' : 'Unverified Student'}
                      </span>
                      <span className="cs-text-muted">{entry.note || 'Status logged'}</span>
                    </div>
                    <span className="cs-text-muted">
                      {entry.reportedBy?.name || entry.reporterRole} •{' '}
                      {formatTimeAgo(entry.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
