import { useEffect, useRef, useState } from 'react';
import { Bus, Clock, MapPin, Navigation, Play, Radio, Square, WifiOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { transitService } from '../../services/transitService';
import { extractApiError } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import ConfirmDialog from '../ui/ConfirmDialog';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';
import { formatShortTime, formatTimeAgo, getRouteOrderedStops, getTrackingModeInfo } from '../../utils/transitUtils';

const GPS_THROTTLE_MS = 4000;

export default function DriverTripControls({
  assignedShuttle,
  assignedRoute,
  activeTrip,
  gpsShareEnabled,
  onToggleGpsShare,
  onTripChanged,
}) {
  const { socket, connectionStatus } = useSocket();
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [gpsStatus, setGpsStatus] = useState({
    state: 'idle', // idle | requesting | sharing | denied | unavailable | error
    message: '',
    accuracyMeters: null,
    lastSentAt: null,
  });
  const lastSentMsRef = useRef(0);

  const orderedStops = getRouteOrderedStops(assignedRoute);
  const trackingInfo = getTrackingModeInfo(activeTrip);
  const eta = activeTrip?.eta;

  // Real browser GPS watchPosition: active ONLY when driver has an active non-simulation trip AND GPS sharing is enabled
  useEffect(() => {
    const shouldWatch = Boolean(
      activeTrip?._id &&
      activeTrip.status !== 'ENDED' &&
      !activeTrip.isDemoSimulation &&
      gpsShareEnabled
    );

    if (!shouldWatch) {
      setGpsStatus((prev) => ({ ...prev, state: 'idle', message: '' }));
      return undefined;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus({
        state: 'unavailable',
        message: 'Browser geolocation is not supported on this device.',
        accuracyMeters: null,
        lastSentAt: null,
      });
      return undefined;
    }

    setGpsStatus((prev) => ({
      ...prev,
      state: 'requesting',
      message: 'Requesting browser GPS permission...',
    }));

    const sendLocation = async (pos) => {
      const nowMs = Date.now();
      if (nowMs - lastSentMsRef.current < GPS_THROTTLE_MS) return;
      lastSentMsRef.current = nowMs;

      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const heading = Number.isFinite(pos.coords.heading) ? Math.round(pos.coords.heading) : 0;
      const speedKmh = Number.isFinite(pos.coords.speed)
        ? Math.round(pos.coords.speed * 3.6)
        : 0;
      const accuracyMeters = Number.isFinite(pos.coords.accuracy)
        ? Math.round(pos.coords.accuracy)
        : null;

      const payload = {
        tripId: activeTrip._id,
        lat,
        lng,
        heading,
        speedKmh,
      };

      const finishSuccess = () => {
        setGpsStatus({
          state: 'sharing',
          message: 'Live GPS coordinates streaming.',
          accuracyMeters,
          lastSentAt: new Date(),
        });
      };

      if (socket && socket.connected) {
        socket.emit('driver:gps:update', payload, async (ack) => {
          if (ack?.ok) {
            finishSuccess();
          } else {
            try {
              await transitService.updateTripLocation(activeTrip._id, { lat, lng, heading, speedKmh });
              finishSuccess();
            } catch (err) {
              setGpsStatus((prev) => ({
                ...prev,
                state: 'error',
                message: extractApiError(err, 'Failed to transmit GPS update.'),
              }));
            }
          }
        });
      } else {
        try {
          await transitService.updateTripLocation(activeTrip._id, { lat, lng, heading, speedKmh });
          finishSuccess();
        } catch (err) {
          setGpsStatus((prev) => ({
            ...prev,
            state: 'error',
            message: extractApiError(err, 'Failed to transmit GPS update.'),
          }));
        }
      }
    };

    const watchId = navigator.geolocation.watchPosition(
      sendLocation,
      (geoErr) => {
        const denied = geoErr.code === 1;
        setGpsStatus({
          state: denied ? 'denied' : 'error',
          message: denied
            ? 'Location permission was denied. Enable browser location permission to share LIVE_GPS.'
            : geoErr.message || 'Unable to acquire GPS fix.',
          accuracyMeters: null,
          lastSentAt: null,
        });
        if (denied) {
          onToggleGpsShare(false);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 4000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [activeTrip?._id, activeTrip?.status, activeTrip?.isDemoSimulation, gpsShareEnabled, socket, onToggleGpsShare]);

  const handleStartTrip = async () => {
    if (!assignedShuttle?._id || !assignedRoute?._id) {
      toast.error('Both a shuttle and route must be assigned by an administrator.');
      return;
    }
    setStarting(true);
    try {
      await transitService.startTrip({
        shuttleId: assignedShuttle._id,
        routeId: assignedRoute._id,
        trackingMode: gpsShareEnabled ? 'LIVE_GPS' : 'NONE',
      });
      toast.success('Trip started.');
      await onTripChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to start trip.'));
    } finally {
      setStarting(false);
    }
  };

  const handleEndTrip = async () => {
    if (!activeTrip?._id) return;
    setEnding(true);
    try {
      await transitService.endTrip(activeTrip._id);
      onToggleGpsShare(false);
      toast.success('Trip ended and GPS sharing stopped.');
      setConfirmEndOpen(false);
      await onTripChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to end trip.'));
    } finally {
      setEnding(false);
    }
  };

  if (!assignedShuttle || !assignedRoute) {
    return (
      <StateMessage
        variant="empty"
        title="Shuttle or Route Not Assigned"
        message="An administrator must assign both a shuttle and a corridor route to your driver profile before starting trips."
      />
    );
  }

  return (
    <section className="cs-card p-3 p-md-4" aria-labelledby="driver-trip-heading">
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-3">
        <div>
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            <Bus size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="driver-trip-heading" className="h5 fw-bold mb-0">
              Trip Dispatch &amp; Route Progress
            </h2>
          </div>
          <p className="small cs-text-muted mb-0">
            Shuttle <strong>{assignedShuttle.busNumber}</strong> ({assignedShuttle.plateNumber}) •{' '}
            {assignedRoute.code} — {assignedRoute.name}
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <StatusBadge
            status={activeTrip ? activeTrip.status : assignedShuttle.serviceState || 'IDLE'}
            labelOverride={activeTrip ? `Trip ${activeTrip.status}` : 'Ready / Idle'}
          />
          {activeTrip && (
            <StatusBadge status={trackingInfo.badgeStatus} labelOverride={trackingInfo.label} />
          )}
        </div>
      </div>

      {/* Trip Action Bar + Location Sharing Readiness */}
      <div
        className="p-3 rounded border mb-3 d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3"
        style={{ backgroundColor: 'var(--cs-surface-subtle)', borderColor: 'var(--cs-border)' }}
      >
        <div>
          <div className="form-check form-switch mb-1">
            <input
              id="driver-gps-toggle"
              className="form-check-input"
              type="checkbox"
              role="switch"
              checked={gpsShareEnabled}
              disabled={Boolean(activeTrip?.isDemoSimulation)}
              onChange={(e) => onToggleGpsShare(e.target.checked)}
            />
            <label className="form-check-label fw-semibold small" htmlFor="driver-gps-toggle">
              Browser GPS Location Sharing ({gpsShareEnabled ? 'Enabled' : 'Disabled'})
            </label>
          </div>
          <div className="small cs-text-muted">
            {activeTrip?.isDemoSimulation
              ? 'This trip is a DEMO_SIMULATION; live browser GPS is disabled to keep modes separated.'
              : gpsStatus.state === 'sharing'
              ? `Live GPS streaming (${connectionStatus === 'connected' ? 'Socket.IO' : 'REST'}) • Last sent ${formatShortTime(gpsStatus.lastSentAt)}${gpsStatus.accuracyMeters ? ` (±${gpsStatus.accuracyMeters}m)` : ''}`
              : gpsStatus.message
              ? gpsStatus.message
              : gpsShareEnabled
              ? 'GPS enabled. Start a trip to request browser geolocation permission and begin streaming.'
              : 'Permission is requested only when enabled during an active trip. Tracking stops automatically when the trip ends.'}
          </div>
          {(gpsStatus.state === 'denied' || gpsStatus.state === 'unavailable' || gpsStatus.state === 'error') && (
            <div className="small mt-1 d-flex align-items-center gap-1" style={{ color: 'var(--cs-danger)' }}>
              <WifiOff size={14} aria-hidden="true" />
              <span>{gpsStatus.message}</span>
            </div>
          )}
        </div>

        <div className="d-flex flex-wrap gap-2 w-100 w-md-auto justify-content-md-end">
          {!activeTrip ? (
            <button
              type="button"
              className="btn cs-btn-primary cs-btn-touch px-4 flex-grow-1 flex-md-grow-0"
              onClick={handleStartTrip}
              disabled={starting}
            >
              <Play size={17} aria-hidden="true" />
              <span>{starting ? 'Starting...' : 'Start Trip'}</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-danger cs-btn-touch px-4 flex-grow-1 flex-md-grow-0"
              onClick={() => setConfirmEndOpen(true)}
              disabled={ending}
            >
              <Square size={16} aria-hidden="true" />
              <span>End Active Trip</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Trip Progress & Next Stop */}
      {activeTrip ? (
        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <div
              className="p-3 rounded border h-100"
              style={{ borderColor: 'var(--cs-border)' }}
            >
              <div className="small cs-text-muted mb-1">Next Stop</div>
              <div className="fw-bold d-flex align-items-center gap-2">
                <Navigation size={16} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                <span>
                  {eta?.nextStop?.stopName || orderedStops[0]?.stop?.name || 'Origin Stop'}
                </span>
              </div>
              <div className="small cs-text-muted mt-1">
                Started {formatTimeAgo(activeTrip.startedAt)} •{' '}
                {eta?.available
                  ? `Estimated ${eta.nextStop?.etaMinutes ?? 0} min`
                  : 'Awaiting GPS update'}
              </div>
            </div>
          </div>

          <div className="col-md-6">
            <div
              className="p-3 rounded border h-100"
              style={{ borderColor: 'var(--cs-border)' }}
            >
              <div className="d-flex justify-content-between align-items-center small mb-1">
                <span className="cs-text-muted">Route Progress</span>
                <span className="fw-bold">{activeTrip.progressPercent || 0}%</span>
              </div>
              <div
                className="progress mb-2"
                style={{ height: '8px' }}
                role="progressbar"
                aria-valuenow={activeTrip.progressPercent || 0}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Current trip progress"
              >
                <div
                  className="progress-bar"
                  style={{
                    width: `${activeTrip.progressPercent || 0}%`,
                    backgroundColor: 'var(--cs-teal)',
                  }}
                />
              </div>
              <div className="small cs-text-muted d-flex align-items-center gap-1">
                {activeTrip.isDemoSimulation ? <Radio size={14} aria-hidden="true" /> : <Clock size={14} aria-hidden="true" />}
                <span>
                  {activeTrip.lastLocationUpdate
                    ? `Last coordinate ${formatTimeAgo(activeTrip.lastLocationUpdate)}`
                    : 'No coordinate sent yet'}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="small cs-text-muted mb-3">
          No trip is currently running for {assignedShuttle.busNumber}. Start a trip when departing.
        </div>
      )}

      {/* Ordered Route Stops */}
      <div>
        <h3 className="h6 fw-bold mb-2 d-flex align-items-center gap-2">
          <MapPin size={16} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
          <span>Assigned Corridor Stops ({orderedStops.length})</span>
        </h3>
        {orderedStops.length === 0 ? (
          <p className="small cs-text-muted mb-0">No stops configured for this route.</p>
        ) : (
          <div className="d-flex flex-wrap gap-2">
            {orderedStops.map((entry, idx) => {
              const isCurrent = activeTrip && idx === (activeTrip.currentStopIndex || 0);
              return (
                <span
                  key={entry.stop._id || entry.sequence}
                  className={`px-2 py-1 rounded border small ${
                    isCurrent ? 'fw-bold' : ''
                  }`}
                  style={{
                    borderColor: isCurrent ? 'var(--cs-teal)' : 'var(--cs-border)',
                    backgroundColor: isCurrent ? 'var(--cs-info-bg)' : 'var(--cs-surface)',
                  }}
                >
                  {entry.sequence}. {entry.stop.name} (+{entry.offsetMinutes}m)
                </span>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmEndOpen}
        title="End Active Trip?"
        message={`Confirm ending the active trip for ${assignedShuttle.busNumber} on ${assignedRoute.code}? Tracking will stop and shuttle status will return to IDLE.`}
        confirmLabel="Yes, End Trip"
        cancelLabel="Keep Active"
        loading={ending}
        onConfirm={handleEndTrip}
        onCancel={() => setConfirmEndOpen(false)}
      />
    </section>
  );
}
