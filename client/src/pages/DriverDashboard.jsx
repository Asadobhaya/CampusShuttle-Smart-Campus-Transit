import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigation, RefreshCw, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { transitService } from '../services/transitService';
import { extractApiError } from '../services/api';
import LoadingSkeleton from '../components/ui/LoadingSkeleton';
import StateMessage from '../components/ui/StateMessage';
import StatusBadge from '../components/ui/StatusBadge';
import DriverTripControls from '../components/driver/DriverTripControls';
import DriverOccupancyPanel from '../components/driver/DriverOccupancyPanel';
import DriverCheckInsPanel from '../components/driver/DriverCheckInsPanel';
import DriverIncidentsPanel from '../components/driver/DriverIncidentsPanel';
import { formatShortTime } from '../utils/transitUtils';

export default function DriverDashboard() {
  const { user, refreshUser } = useAuth();
  const { socket, connectionStatus } = useSocket();
  const [gpsShareEnabled, setGpsShareEnabled] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const [routes, setRoutes] = useState([]);
  const [shuttles, setShuttles] = useState([]);
  const [activeTrips, setActiveTrips] = useState([]);
  const [alertsState, setAlertsState] = useState({ loading: true, items: [], error: null });
  const [checkInsState, setCheckInsState] = useState({
    loading: true,
    totalWaiting: 0,
    stops: [],
    error: null,
  });
  const [coreLoading, setCoreLoading] = useState(true);
  const [coreError, setCoreError] = useState(null);
  const hasLoadedCoreRef = useRef(false);

  const assignedRouteId = user?.assignedRoute?._id || user?.assignedRoute || null;

  const loadCoreData = useCallback(async () => {
    if (!hasLoadedCoreRef.current) {
      setCoreLoading(true);
    }
    setCoreError(null);
    try {
      const [routesRes, shuttlesRes, tripsRes] = await Promise.all([
        transitService.getRoutes({ activeOnly: 'false' }),
        transitService.getShuttles({ activeOnly: 'false' }),
        transitService.getActiveTrips(),
      ]);
      setRoutes(routesRes.routes || []);
      setShuttles(shuttlesRes.shuttles || []);
      setActiveTrips(tripsRes.trips || []);
      hasLoadedCoreRef.current = true;
    } catch (err) {
      setCoreError(extractApiError(err, 'Unable to load driver operations data.'));
    } finally {
      setCoreLoading(false);
    }
  }, []);

  const loadAlerts = useCallback(async () => {
    setAlertsState((prev) => ({
      ...prev,
      loading: prev.items.length === 0,
      error: null,
    }));
    try {
      const res = await transitService.getAlerts();
      setAlertsState({ loading: false, items: res.alerts || [], error: null });
    } catch (err) {
      setAlertsState((prev) => ({
        loading: false,
        items: prev.items,
        error: extractApiError(err, 'Unable to load alerts.'),
      }));
    }
  }, []);

  const assignedShuttle = useMemo(() => {
    const id = user?.assignedShuttle?._id || user?.assignedShuttle;
    return shuttles.find((s) => s._id === id) || user?.assignedShuttle || null;
  }, [shuttles, user]);

  const assignedRoute = useMemo(() => {
    const id =
      user?.assignedRoute?._id ||
      user?.assignedRoute ||
      assignedShuttle?.assignedRoute?._id ||
      assignedShuttle?.assignedRoute;
    return routes.find((r) => r._id === id) || user?.assignedRoute || null;
  }, [routes, user, assignedShuttle]);

  const loadCheckIns = useCallback(async () => {
    if (!assignedRouteId) {
      setCheckInsState({ loading: false, totalWaiting: 0, stops: [], error: null });
      return;
    }
    setCheckInsState((prev) => ({
      ...prev,
      loading: prev.stops.length === 0 && prev.totalWaiting === 0,
      error: null,
    }));
    try {
      const res = await transitService.getDriverRouteCheckIns(assignedRouteId);
      setCheckInsState({
        loading: false,
        totalWaiting: res.totalWaiting || 0,
        stops: res.stops || [],
        error: null,
      });
    } catch (err) {
      setCheckInsState((prev) => ({
        loading: false,
        totalWaiting: prev.totalWaiting,
        stops: prev.stops,
        error: extractApiError(err, 'Unable to load route check-ins.'),
      }));
    }
  }, [assignedRouteId]);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    await Promise.allSettled([loadCoreData(), loadAlerts(), loadCheckIns()]);
    setLastSyncedAt(new Date());
    setRefreshing(false);
  }, [loadCoreData, loadAlerts, loadCheckIns]);

  const handleManualRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.allSettled([refreshUser(), loadCoreData(), loadAlerts(), loadCheckIns()]);
    setLastSyncedAt(new Date());
    setRefreshing(false);
  }, [refreshUser, loadCoreData, loadAlerts, loadCheckIns]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Live Socket.IO updates for assigned route check-ins, trips, occupancy & alerts
  useEffect(() => {
    if (!socket) return undefined;

    if (assignedRouteId) {
      socket.emit('driver:route:subscribe', { routeId: assignedRouteId });
      socket.emit('route:subscribe', { routeId: assignedRouteId });
    }

    const onTripUpdate = ({ trip }) => {
      if (!trip?._id) return;
      setActiveTrips((prev) => {
        const rest = prev.filter((t) => t._id !== trip._id);
        return [trip, ...rest];
      });
    };

    const onTripEnded = ({ tripId }) => {
      if (!tripId) return;
      setActiveTrips((prev) => prev.filter((t) => t._id !== tripId));
      setGpsShareEnabled(false);
    };

    const onOccupancyUpdated = (payload) => {
      if (!payload?.shuttleId || !payload.isOfficial) return;
      setShuttles((prev) =>
        prev.map((sh) =>
          sh._id === payload.shuttleId
            ? {
                ...sh,
                occupancy: payload.occupancy,
                occupancySource: payload.occupancySource,
                occupancyUpdatedAt: payload.occupancyUpdatedAt,
              }
            : sh
        )
      );
    };

    const onCheckInEvent = () => loadCheckIns();
    const onAlertEvent = () => loadAlerts();

    socket.on('trip:started', onTripUpdate);
    socket.on('trip:location:updated', onTripUpdate);
    socket.on('trip:ended', onTripEnded);
    socket.on('occupancy:updated', onOccupancyUpdated);
    socket.on('checkin:created', onCheckInEvent);
    socket.on('checkin:cancelled', onCheckInEvent);
    socket.on('alert:created', onAlertEvent);
    socket.on('alert:resolved', onAlertEvent);

    return () => {
      socket.off('trip:started', onTripUpdate);
      socket.off('trip:location:updated', onTripUpdate);
      socket.off('trip:ended', onTripEnded);
      socket.off('occupancy:updated', onOccupancyUpdated);
      socket.off('checkin:created', onCheckInEvent);
      socket.off('checkin:cancelled', onCheckInEvent);
      socket.off('alert:created', onAlertEvent);
      socket.off('alert:resolved', onAlertEvent);
    };
  }, [socket, assignedRouteId, loadCheckIns, loadAlerts]);

  const activeTrip = useMemo(() => {
    if (!assignedShuttle?._id) return null;
    return (
      activeTrips.find(
        (t) => t.shuttle?._id === assignedShuttle._id || t.shuttle === assignedShuttle._id
      ) || null
    );
  }, [activeTrips, assignedShuttle]);

  return (
    <div className="container py-4">
      {/* Driver Profile Hero Banner */}
      <div className="cs-dash-hero p-3 p-md-4 mb-3">
        <div className="position-relative z-1 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <div className="cs-dash-hero-icon d-inline-flex align-items-center justify-content-center flex-shrink-0">
              <Navigation size={22} aria-hidden="true" />
            </div>
            <div>
              <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                <h1 className="h4 fw-bold mb-0 text-white">Driver Operations Console</h1>
                <span className="badge rounded-pill cs-pill-teal">
                  {user?.role === 'ADMIN' ? 'Admin Preview' : 'Approved Driver'}
                </span>
              </div>
              <p className="small cs-dash-hero-sub mb-0">
                <strong className="text-white">{user?.name}</strong> ({user?.email}) •{' '}
                {lastSyncedAt ? `Last synced at ${formatShortTime(lastSyncedAt)}` : 'Syncing...'}
              </p>
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <StatusBadge
              status={connectionStatus === 'connected' ? 'LIVE_GPS' : 'IDLE'}
              labelOverride={connectionStatus === 'connected' ? 'Socket Live' : 'REST Fallback'}
            />
            <button
              type="button"
              className="btn btn-sm btn-outline-light-soft cs-btn-touch px-3"
              onClick={handleManualRefresh}
              disabled={refreshing}
            >
              <RefreshCw size={15} className={refreshing ? 'cs-spin' : ''} aria-hidden="true" />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {user?.role === 'ADMIN' && !assignedShuttle && (
          <div className="position-relative z-1 mt-3 p-2 px-3 cs-dash-kpi small d-flex align-items-center gap-2">
            <Shield size={16} className="text-warning flex-shrink-0" aria-hidden="true" />
            <span>
              Signed in as ADMIN without a shuttle assignment. Sign in as an approved driver
              (e.g. <code>tariq.driver@ist.edu.pk</code>) to test driver-assigned trips.
            </span>
          </div>
        )}
      </div>

      {coreLoading ? (
        <LoadingSkeleton lines={6} height="1.4rem" />
      ) : coreError ? (
        <StateMessage
          variant="error"
          title="Unable to load driver workspace"
          message={coreError}
          onRetry={refreshAll}
        />
      ) : (
        <div className="d-flex flex-column gap-3">
          <DriverTripControls
            assignedShuttle={assignedShuttle}
            assignedRoute={assignedRoute}
            activeTrip={activeTrip}
            gpsShareEnabled={gpsShareEnabled}
            onToggleGpsShare={setGpsShareEnabled}
            onTripChanged={refreshAll}
          />

          <div className="row g-3">
            <div className="col-lg-6">
              <DriverOccupancyPanel
                assignedShuttle={assignedShuttle}
                onUpdated={loadCoreData}
              />
            </div>
            <div className="col-lg-6">
              <DriverCheckInsPanel
                checkInsState={checkInsState}
                assignedRoute={assignedRoute}
                onRefresh={loadCheckIns}
              />
            </div>
          </div>

          <DriverIncidentsPanel
            currentUser={user}
            assignedRoute={assignedRoute}
            assignedShuttle={assignedShuttle}
            alerts={alertsState.items}
            loading={alertsState.loading}
            error={alertsState.error}
            onRetry={loadAlerts}
            onAlertChanged={loadAlerts}
          />
        </div>
      )}
    </div>
  );
}
