import { AlertTriangle, Bus, CalendarClock, CheckCircle2, Clock, Navigation, Radio } from 'lucide-react';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';
import {
  formatShortTime,
  formatTimeAgo,
  getNextScheduledDeparture,
  getTrackingModeInfo,
} from '../../utils/transitUtils';

export default function EtaOverviewCards({
  selectedRoute,
  activeTrips = [],
  schedules = [],
  loading,
  error,
  onRetry,
}) {
  if (loading) {
    return (
      <div className="row g-3">
        <div className="col-lg-8">
          <LoadingSkeleton lines={4} />
        </div>
        <div className="col-lg-4">
          <LoadingSkeleton lines={4} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <StateMessage
        variant="error"
        title="Unable to load live trip & ETA data"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  const routeTrips = activeTrips.filter(
    (t) => !selectedRoute || t.route?._id === selectedRoute._id
  );
  const nextScheduled = getNextScheduledDeparture(schedules, selectedRoute?._id);

  return (
    <div className="row g-3">
      {/* Primary Active Trip / ETA Card */}
      <div className="col-lg-8">
        {routeTrips.length > 0 ? (
          <div className="d-flex flex-column gap-3">
            {routeTrips.map((trip) => {
              const mode = getTrackingModeInfo(trip);
              const eta = trip.eta || {};
              const nextStop = eta.nextStop;
              const occupancy = trip.shuttle?.occupancy || 'EMPTY';

              return (
                <article key={trip._id} className="cs-card p-3 p-md-4">
                  <div className="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-3">
                    <div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <Bus size={18} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                        <h2 className="h5 fw-bold mb-0">
                          {trip.shuttle?.busNumber || 'Assigned Shuttle'}
                        </h2>
                        <span className="small cs-text-muted">
                          ({trip.shuttle?.plateNumber || 'Plate N/A'})
                        </span>
                      </div>
                      <p className="small cs-text-muted mb-0">
                        {trip.route?.name || selectedRoute?.name} • Driver:{' '}
                        <strong>{trip.driver?.name || 'Assigned Driver'}</strong>
                      </p>
                    </div>

                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <StatusBadge status={mode.badgeStatus} labelOverride={mode.label} />
                      <StatusBadge status={occupancy} />
                    </div>
                  </div>

                  {mode.isDemo && (
                    <div
                      className="rounded p-2 px-3 mb-3 small d-flex align-items-center gap-2"
                      style={{
                        backgroundColor: 'var(--cs-warning-bg)',
                        color: 'var(--cs-warning)',
                        border: '1px solid currentColor',
                      }}
                      role="status"
                    >
                      <Radio size={16} aria-hidden="true" />
                      <span>
                        <strong>DEMO SIMULATION:</strong> Shuttle coordinates and ETAs below are
                        produced by a controlled route simulation, not live vehicle GPS.
                      </span>
                    </div>
                  )}

                  {eta.available && eta.isStale && (
                    <div
                      className="rounded p-2 px-3 mb-3 small d-flex align-items-center gap-2"
                      style={{
                        backgroundColor: 'var(--cs-warning-bg)',
                        color: 'var(--cs-warning)',
                        border: '1px solid currentColor',
                      }}
                      role="status"
                    >
                      <AlertTriangle size={16} aria-hidden="true" />
                      <span>
                        Last location update was {formatTimeAgo(trip.lastLocationUpdate)}. ETA may
                        be stale until a new update arrives.
                      </span>
                    </div>
                  )}

                  {!eta.available ? (
                    <div
                      className="p-3 rounded mb-3 small"
                      style={{ backgroundColor: 'var(--cs-surface-subtle)' }}
                    >
                      <div className="fw-semibold mb-1 d-flex align-items-center gap-2">
                        <Clock size={16} aria-hidden="true" />
                        <span>Live ETA Unavailable</span>
                      </div>
                      <p className="cs-text-muted mb-0">
                        {eta.reason || 'Trip is active, awaiting initial location update.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="row g-3 mb-3">
                        <div className="col-sm-6">
                          <div
                            className="p-3 rounded h-100"
                            style={{ backgroundColor: 'var(--cs-surface-subtle)' }}
                          >
                            <div className="small cs-text-muted mb-1">Next Stop</div>
                            <div className="fw-bold">{nextStop?.stopName || 'Route Terminal'}</div>
                            <div className="small mt-1 d-flex align-items-center gap-1" style={{ color: 'var(--cs-teal)' }}>
                              <Navigation size={14} aria-hidden="true" />
                              <span>
                                {nextStop?.etaMinutes === 0
                                  ? 'Arriving now (estimate)'
                                  : typeof nextStop?.etaMinutes === 'number'
                                  ? `Estimated ~${nextStop.etaMinutes} min`
                                  : 'ETA unavailable'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="col-sm-6">
                          <div
                            className="p-3 rounded h-100"
                            style={{ backgroundColor: 'var(--cs-surface-subtle)' }}
                          >
                            <div className="small cs-text-muted mb-1">Corridor Progress</div>
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <span className="fw-bold">{trip.progressPercent || 0}%</span>
                              <span className="small cs-text-muted">
                                Updated {formatShortTime(trip.lastLocationUpdate)}
                              </span>
                            </div>
                            <div
                              className="progress"
                              style={{ height: '8px' }}
                              role="progressbar"
                              aria-valuenow={trip.progressPercent || 0}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-label="Shuttle route progress"
                            >
                              <div
                                className="progress-bar"
                                style={{
                                  width: `${trip.progressPercent || 0}%`,
                                  backgroundColor: 'var(--cs-teal)',
                                }}
                              />
                            </div>
                            <div className="small cs-text-muted mt-1">
                              {formatTimeAgo(trip.lastLocationUpdate)}
                            </div>
                          </div>
                        </div>
                      </div>

                      {Array.isArray(eta.stops) && eta.stops.length > 0 && (
                        <div>
                          <div className="small fw-semibold mb-2">Live Corridor Stop Timeline</div>
                          <div className="d-flex flex-wrap align-items-stretch gap-2">
                            {eta.stops.map((st, idx) => {
                              const isPassed = st.status === 'PASSED';
                              const isNext = nextStop && (nextStop.stopId === st.stopId || nextStop.sequence === st.sequence);
                              return (
                                <div
                                  key={st.stopId || st.sequence}
                                  className="cs-timeline-chip px-3 py-2 rounded-3 border small d-flex align-items-center gap-2"
                                  style={{
                                    borderColor: isNext
                                      ? 'var(--cs-amber)'
                                      : isPassed
                                      ? 'var(--cs-teal)'
                                      : 'var(--cs-border)',
                                    backgroundColor: isNext
                                      ? 'var(--cs-amber-bg)'
                                      : isPassed
                                      ? 'var(--cs-info-bg)'
                                      : 'var(--cs-surface)',
                                    opacity: isPassed ? 0.85 : 1,
                                  }}
                                >
                                  <span
                                    className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0 fw-bold"
                                    style={{
                                      width: '22px',
                                      height: '22px',
                                      fontSize: '0.72rem',
                                      backgroundColor: isNext
                                        ? 'var(--cs-amber)'
                                        : isPassed
                                        ? 'var(--cs-teal)'
                                        : 'var(--cs-surface-subtle)',
                                      color: isNext || isPassed ? '#FFFFFF' : 'var(--cs-text-secondary)',
                                    }}
                                  >
                                    {isPassed ? <CheckCircle2 size={13} aria-hidden="true" /> : st.sequence || idx + 1}
                                  </span>
                                  <div>
                                    <div className="fw-semibold lh-sm">{st.stopName}</div>
                                    <div style={{ fontSize: '0.72rem', color: isNext ? 'var(--cs-warning)' : 'var(--cs-text-secondary)' }}>
                                      {isPassed
                                        ? 'Passed'
                                        : st.etaMinutes === 0
                                        ? 'Arriving now'
                                        : typeof st.etaMinutes === 'number'
                                        ? `~${st.etaMinutes} min`
                                        : 'Scheduled'}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="cs-card p-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <div className="d-flex align-items-center gap-2">
                  <Clock size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                  <h2 className="h5 fw-bold mb-0">No Active Trip on Selected Route</h2>
                </div>
                <StatusBadge status="SCHEDULED" />
              </div>
              <p className="small cs-text-muted mb-3">
                No shuttle currently has an active GPS or simulation trip on{' '}
                <strong>{selectedRoute?.name || 'this corridor'}</strong>. Below is the configured
                timetable estimate (not live GPS).
              </p>
            </div>

            {nextScheduled ? (
              <div
                className="p-3 rounded d-flex flex-wrap align-items-center justify-content-between gap-2"
                style={{ backgroundColor: 'var(--cs-surface-subtle)' }}
              >
                <div>
                  <div className="small cs-text-muted">
                    Next Scheduled Departure ({nextScheduled.isTomorrow ? 'Next Service Day' : 'Today'})
                  </div>
                  <div className="fw-bold fs-5">
                    {nextScheduled.schedule.departureTime} → {nextScheduled.schedule.arrivalTime}
                  </div>
                  <div className="small cs-text-muted">
                    {nextScheduled.schedule.shift === 'AFTERNOON_FROM_IST'
                      ? 'Afternoon (From IST)'
                      : 'Morning (To IST)'}{' '}
                    • Shuttle {nextScheduled.schedule.shuttle?.busNumber || 'TBA'}
                  </div>
                </div>
                <StatusBadge status="SCHEDULED" labelOverride="Scheduled Timetable" />
              </div>
            ) : (
              <div className="small cs-text-muted">
                No timetable entries found for this route yet.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Summary Card: Route Metadata & Other Active Fleet */}
      <div className="col-lg-4">
        <div className="cs-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 mb-2">
              <CalendarClock size={18} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
              <h2 className="h6 fw-bold mb-0">Corridor Summary</h2>
            </div>

            {selectedRoute ? (
              <div className="d-flex flex-column gap-2 small">
                <div>
                  <span className="cs-text-muted d-block">Selected Route</span>
                  <strong>{selectedRoute.name}</strong> ({selectedRoute.code})
                </div>
                <div className="d-flex flex-wrap gap-3">
                  <div>
                    <span className="cs-text-muted d-block">Direction</span>
                    <strong>{selectedRoute.direction === 'FROM_IST' ? 'From IST' : 'To IST'}</strong>
                  </div>
                  <div>
                    <span className="cs-text-muted d-block">Est. Journey</span>
                    <strong>~{selectedRoute.estimatedDurationMinutes} min</strong>
                  </div>
                  <div>
                    <span className="cs-text-muted d-block">Stops</span>
                    <strong>{selectedRoute.stops?.length || 0}</strong>
                  </div>
                </div>
              </div>
            ) : (
              <p className="small cs-text-muted mb-0">Select a corridor to view route summary.</p>
            )}
          </div>

          <div className="pt-2 border-top" style={{ borderColor: 'var(--cs-border)' }}>
            <div className="small fw-semibold mb-1">
              Active Fleet System-Wide ({activeTrips.length})
            </div>
            {activeTrips.length === 0 ? (
              <p className="small cs-text-muted mb-0">
                0 active trips running right now. Scheduled departures are shown in the Schedules tab.
              </p>
            ) : (
              <ul className="list-unstyled mb-0 d-flex flex-column gap-1 small">
                {activeTrips.map((t) => {
                  const m = getTrackingModeInfo(t);
                  return (
                    <li key={t._id} className="d-flex justify-content-between align-items-center gap-2">
                      <span className="text-truncate">
                        <strong>{t.shuttle?.busNumber}</strong> ({t.route?.code})
                      </span>
                      <StatusBadge status={m.badgeStatus} labelOverride={m.isDemo ? 'DEMO SIM' : m.isLive ? 'GPS' : 'ACTIVE'} />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
