import { useState } from 'react';
import {
  AlertTriangle,
  Bus,
  MapPin,
  Navigation,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Route as RouteIcon,
  Square,
  UserCheck,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { transitService } from '../../services/transitService';
import { extractApiError } from '../../services/api';
import ConfirmDialog from '../ui/ConfirmDialog';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';
import { formatTimeAgo, getTrackingModeInfo } from '../../utils/transitUtils';

export default function AdminOverviewPanel({
  stats,
  loadingStats,
  errorStats,
  onRetryStats,
  routes = [],
  shuttles = [],
  activeTrips = [],
  simulations = [],
  onRefreshAll,
  onJumpTab,
}) {
  const [simShuttleId, setSimShuttleId] = useState('');
  const [simRouteId, setSimRouteId] = useState('');
  const [simSpeed, setSimSpeed] = useState('1');
  const [startingSim, setStartingSim] = useState(false);
  const [busySimTripId, setBusySimTripId] = useState(null);
  const [endingTrip, setEndingTrip] = useState(null);
  const [endingBusy, setEndingBusy] = useState(false);

  const selectedShuttleId = simShuttleId || shuttles[0]?._id || '';
  const selectedShuttle = shuttles.find((s) => s._id === selectedShuttleId);
  const effectiveRouteId =
    simRouteId ||
    selectedShuttle?.assignedRoute?._id ||
    selectedShuttle?.assignedRoute ||
    routes[0]?._id ||
    '';

  const handleStartSimulation = async (e) => {
    e.preventDefault();
    if (!selectedShuttleId || !effectiveRouteId) {
      toast.error('Select both a shuttle and a route.');
      return;
    }
    setStartingSim(true);
    try {
      await adminService.startSimulation({
        shuttleId: selectedShuttleId,
        routeId: effectiveRouteId,
        speedMultiplier: Number(simSpeed) || 1,
      });
      toast.success('Demo simulation started and moving along route geometry.');
      await onRefreshAll();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to start demo simulation.'));
    } finally {
      setStartingSim(false);
    }
  };

  const handleSimAction = async (tripId, action) => {
    setBusySimTripId(tripId);
    try {
      if (action === 'pause') {
        await adminService.pauseSimulation(tripId);
        toast.success('Simulation paused.');
      } else if (action === 'resume') {
        await adminService.resumeSimulation(tripId);
        toast.success('Simulation resumed.');
      } else if (action === 'reset') {
        await adminService.resetSimulation(tripId);
        toast.success('Simulation reset to route origin.');
      } else if (action === 'stop') {
        await adminService.stopSimulation(tripId);
        toast.success('Simulation stopped.');
      }
      await onRefreshAll();
    } catch (err) {
      toast.error(extractApiError(err, `Simulation ${action} failed.`));
    } finally {
      setBusySimTripId(null);
    }
  };

  const handleSimSpeedChange = async (tripId, speedMultiplier) => {
    setBusySimTripId(tripId);
    try {
      await adminService.setSimulationSpeed(tripId, Number(speedMultiplier));
      toast.success(`Simulation speed set to ${speedMultiplier}x.`);
      await onRefreshAll();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to change simulation speed.'));
    } finally {
      setBusySimTripId(null);
    }
  };

  const handleEndTrip = async () => {
    if (!endingTrip?._id) return;
    setEndingBusy(true);
    try {
      await transitService.endTrip(endingTrip._id);
      toast.success('Active trip ended.');
      setEndingTrip(null);
      await onRefreshAll();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to end trip.'));
    } finally {
      setEndingBusy(false);
    }
  };

  const statCards = stats
    ? [
        { label: 'Students', value: stats.totalStudents, Icon: Users, accent: '', iconStyle: { backgroundColor: 'var(--cs-info-bg)', color: 'var(--cs-teal)' } },
        { label: 'Approved Drivers', value: stats.approvedDrivers, Icon: UserCheck, accent: 'cs-accent-emerald', iconStyle: { backgroundColor: 'var(--cs-success-bg)', color: 'var(--cs-success)' } },
        { label: 'Pending Drivers', value: stats.pendingDrivers, Icon: UserCheck, accent: 'cs-accent-amber', iconStyle: { backgroundColor: 'var(--cs-warning-bg)', color: 'var(--cs-warning)' }, actionTab: 'users' },
        { label: 'Active Shuttles', value: `${stats.activeShuttles} / ${stats.totalShuttles}`, Icon: Bus, accent: '', iconStyle: { backgroundColor: 'var(--cs-info-bg)', color: 'var(--cs-teal)' } },
        { label: 'Routes / Stops', value: `${stats.totalRoutes} / ${stats.totalStops}`, Icon: RouteIcon, accent: 'cs-accent-navy', iconStyle: { backgroundColor: 'rgba(22, 49, 86, 0.12)', color: 'var(--cs-deep-blue)' } },
        { label: 'Active Trips', value: stats.activeTrips, Icon: Navigation, accent: 'cs-accent-emerald', iconStyle: { backgroundColor: 'var(--cs-success-bg)', color: 'var(--cs-success)' } },
        { label: 'Active Alerts', value: stats.activeAlerts, Icon: AlertTriangle, accent: stats.activeAlerts > 0 ? 'cs-accent-rose' : 'cs-accent-emerald', iconStyle: { backgroundColor: stats.activeAlerts > 0 ? 'var(--cs-danger-bg)' : 'var(--cs-success-bg)', color: stats.activeAlerts > 0 ? 'var(--cs-danger)' : 'var(--cs-success)' }, actionTab: 'logs' },
        { label: 'Waiting Check-Ins', value: stats.waitingCheckIns, Icon: MapPin, accent: 'cs-accent-amber', iconStyle: { backgroundColor: 'var(--cs-amber-bg)', color: 'var(--cs-amber)' } },
      ]
    : [];

  return (
    <div className="d-flex flex-column gap-3">
      {/* Real DB-Derived Statistics */}
      <section aria-labelledby="admin-stats-heading">
        <h2 id="admin-stats-heading" className="h5 fw-bold mb-3">
          Live Database Overview
        </h2>

        {loadingStats && <LoadingSkeleton lines={4} />}
        {!loadingStats && errorStats && (
          <StateMessage
            variant="error"
            title="Unable to load admin statistics"
            message={errorStats}
            onRetry={onRetryStats}
          />
        )}
        {!loadingStats && !errorStats && stats && (
          <div className="row g-3">
            {statCards.map(({ label, value, Icon, accent, iconStyle, actionTab }) => (
              <div key={label} className="col-6 col-md-4 col-xl-3">
                <div className={`cs-card cs-card-interactive cs-stat-card ${accent} p-3 h-100 d-flex flex-column justify-content-between`}>
                  <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                    <span className="small cs-text-muted fw-semibold">{label}</span>
                    <span className="cs-stat-icon" style={iconStyle}>
                      <Icon size={19} aria-hidden="true" />
                    </span>
                  </div>
                  <div className="d-flex align-items-end justify-content-between gap-2">
                    <span className="fs-3 fw-bold lh-1 cs-heading">{value}</span>
                    {actionTab && Number(value) > 0 && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary rounded-pill py-0 px-2"
                        onClick={() => onJumpTab(actionTab)}
                      >
                        Review
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Server-Side Demo Simulation Engine Controls */}
      <section className="cs-card p-3 p-md-4" aria-labelledby="admin-sim-heading">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <div className="d-flex align-items-center gap-2">
            <Radio size={20} style={{ color: 'var(--cs-warning)' }} aria-hidden="true" />
            <h2 id="admin-sim-heading" className="h5 fw-bold mb-0">
              Server-Side Demo Simulation Engine
            </h2>
          </div>
          <StatusBadge status="DEMO_SIMULATION" labelOverride="DEMO SIMULATION" />
        </div>

        <p className="small cs-text-muted mb-3">
          Moves demo shuttles along configured route coordinates in MongoDB and broadcasts live
          positions via Socket.IO. Simulated trips are strictly separated from <code>LIVE_GPS</code>.
        </p>

        <form onSubmit={handleStartSimulation} className="row g-2 align-items-end mb-4">
          <div className="col-md-3">
            <label htmlFor="sim-shuttle" className="form-label small fw-semibold mb-1">
              Shuttle
            </label>
            <select
              id="sim-shuttle"
              className="form-select"
              value={selectedShuttleId}
              onChange={(e) => setSimShuttleId(e.target.value)}
            >
              {shuttles.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.busNumber} ({s.serviceState})
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-4">
            <label htmlFor="sim-route" className="form-label small fw-semibold mb-1">
              Corridor Route
            </label>
            <select
              id="sim-route"
              className="form-select"
              value={effectiveRouteId}
              onChange={(e) => setSimRouteId(e.target.value)}
            >
              {routes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.code} — {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-2">
            <label htmlFor="sim-speed" className="form-label small fw-semibold mb-1">
              Speed
            </label>
            <select
              id="sim-speed"
              className="form-select"
              value={simSpeed}
              onChange={(e) => setSimSpeed(e.target.value)}
            >
              <option value="0.5">0.5x (Slow)</option>
              <option value="1">1x (Normal)</option>
              <option value="2">2x (Fast)</option>
              <option value="4">4x (Demo)</option>
            </select>
          </div>

          <div className="col-6 col-md-3">
            <button
              type="submit"
              className="btn cs-btn-primary cs-btn-touch w-100"
              disabled={startingSim || shuttles.length === 0 || routes.length === 0}
            >
              <Play size={16} aria-hidden="true" />
              <span>{startingSim ? 'Starting...' : 'Start Simulation'}</span>
            </button>
          </div>
        </form>

        {/* Active Simulation Runners */}
        {simulations.length > 0 && (
          <div className="mb-4">
            <h3 className="h6 fw-bold mb-2">Running Simulation Loops ({simulations.length})</h3>
            <div className="d-flex flex-column gap-2">
              {simulations.map((sim) => {
                const busy = busySimTripId === sim.tripId;
                return (
                  <div
                    key={sim.tripId}
                    className="p-3 cs-sim-active-card d-flex flex-wrap align-items-center justify-content-between gap-3"
                  >
                    <div className="flex-grow-1" style={{ minWidth: '220px' }}>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <strong>{sim.busNumber}</strong>
                        <span className="small cs-text-muted">({sim.routeCode})</span>
                        <StatusBadge
                          status={sim.status === 'PAUSED' ? 'PAUSED' : 'DEMO_SIMULATION'}
                          labelOverride={`DEMO SIM • ${sim.status}`}
                        />
                      </div>
                      <div className="small cs-text-muted mb-2">
                        Progress: <strong>{sim.progressPercent}%</strong> (Step {sim.stepIndex + 1}/
                        {sim.totalSteps}) • Speed: {sim.speedMultiplier}x
                      </div>
                      <div className="progress" style={{ height: '6px' }}>
                        <div
                          className="progress-bar"
                          style={{ width: `${sim.progressPercent}%`, backgroundColor: 'var(--cs-teal)' }}
                        />
                      </div>
                    </div>

                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <select
                        aria-label={`Simulation speed for ${sim.busNumber}`}
                        className="form-select form-select-sm"
                        style={{ width: 'auto' }}
                        value={String(sim.speedMultiplier)}
                        disabled={busy}
                        onChange={(e) => handleSimSpeedChange(sim.tripId, e.target.value)}
                      >
                        <option value="0.5">0.5x</option>
                        <option value="1">1x</option>
                        <option value="2">2x</option>
                        <option value="4">4x</option>
                      </select>

                      {sim.status === 'PAUSED' ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-success"
                          disabled={busy}
                          onClick={() => handleSimAction(sim.tripId, 'resume')}
                        >
                          <Play size={14} aria-hidden="true" /> Resume
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm btn-warning"
                          disabled={busy}
                          onClick={() => handleSimAction(sim.tripId, 'pause')}
                        >
                          <Pause size={14} aria-hidden="true" /> Pause
                        </button>
                      )}

                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        disabled={busy}
                        onClick={() => handleSimAction(sim.tripId, 'reset')}
                      >
                        <RotateCcw size={14} aria-hidden="true" /> Reset
                      </button>

                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        disabled={busy}
                        onClick={() => handleSimAction(sim.tripId, 'stop')}
                      >
                        <Square size={14} aria-hidden="true" /> Stop
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Trips Table */}
        <h3 className="h6 fw-bold mb-2">All Active Fleet Trips ({activeTrips.length})</h3>
        {activeTrips.length === 0 ? (
          <StateMessage
            variant="empty"
            title="No active trips"
            message="Start a demo simulation above or wait for an approved driver to start a live trip."
          />
        ) : (
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col">Shuttle</th>
                  <th scope="col">Route</th>
                  <th scope="col">Mode</th>
                  <th scope="col">Progress</th>
                  <th scope="col">Updated</th>
                  <th scope="col" className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {activeTrips.map((trip) => {
                  const mode = getTrackingModeInfo(trip);
                  return (
                    <tr key={trip._id}>
                      <td className="fw-semibold">{trip.shuttle?.busNumber || 'Shuttle'}</td>
                      <td>{trip.route?.code || 'Route'}</td>
                      <td>
                        <StatusBadge status={mode.badgeStatus} labelOverride={mode.label} />
                      </td>
                      <td>{trip.progressPercent || 0}%</td>
                      <td className="small cs-text-muted">
                        {formatTimeAgo(trip.lastLocationUpdate || trip.startedAt)}
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => setEndingTrip(trip)}
                        >
                          <Square size={14} aria-hidden="true" />
                          <span className="ms-1">End</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(endingTrip)}
        title="End Active Trip?"
        message={`Stop active trip for ${endingTrip?.shuttle?.busNumber || 'this shuttle'} on ${
          endingTrip?.route?.code || 'route'
        }?`}
        confirmLabel="Yes, End Trip"
        loading={endingBusy}
        onConfirm={handleEndTrip}
        onCancel={() => setEndingTrip(null)}
      />
    </div>
  );
}
