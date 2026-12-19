import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Bus,
  Calendar,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Star,
  Ticket,
  UserCheck,
  Users,
  WifiOff,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { transitService } from '../services/transitService';
import { extractApiError } from '../services/api';
import StatusBadge from '../components/ui/StatusBadge';
import EtaOverviewCards from '../components/student/EtaOverviewCards';
import StudentMapSection from '../components/student/StudentMapSection';
import SeatAlertPanel from '../components/student/SeatAlertPanel';
import SeatBookingPanel from '../components/student/SeatBookingPanel';
import ScheduleSection from '../components/student/ScheduleSection';
import StopCheckInPanel from '../components/student/StopCheckInPanel';
import DriverDirectorySection from '../components/student/DriverDirectorySection';
import AlertsNotificationsPanel from '../components/student/AlertsNotificationsPanel';
import {
  formatCountdown,
  formatShortTime,
  getDistanceKm,
  getNextScheduledDeparture,
  getRemainingSeconds,
  getRouteOrderedStops,
  getTrackingModeInfo,
} from '../utils/transitUtils';

const FAV_COMMUTE_KEY = 'cs_student_fav_commute_v1';

function readFavoriteCommute() {
  try {
    const raw = localStorage.getItem(FAV_COMMUTE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const TABS = [
  { id: 'overview', label: 'Live Map & ETA', Icon: Navigation },
  { id: 'book-seat', label: 'Book Seat & Invoices', Icon: Ticket },
  { id: 'seat-alert', label: 'Seat Alert', Icon: Users },
  { id: 'schedules', label: 'Schedules', Icon: Calendar },
  { id: 'check-in', label: 'Stop Check-In', Icon: MapPin },
  { id: 'drivers', label: 'Drivers', Icon: UserCheck },
  { id: 'alerts', label: 'Alerts & Inbox', Icon: Bell },
];

export default function StudentDashboard() {
  const { user } = useAuth();
  const { socket, connectionStatus, subscribeRoute, unsubscribeRoute } = useSocket();
  const [activeTab, setActiveTab] = useState('overview');
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [occupancyRefreshTrigger, setOccupancyRefreshTrigger] = useState(0);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const hadConnectedOnceRef = useRef(false);

  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [selectedStopId, setSelectedStopId] = useState('');
  const [locatingNearest, setLocatingNearest] = useState(false);
  const [nearestInfo, setNearestInfo] = useState(null);
  const [favoriteCommute, setFavoriteCommute] = useState(readFavoriteCommute);

  const [routesState, setRoutesState] = useState({ loading: true, items: [], error: null });
  const [stopsState, setStopsState] = useState({ loading: true, items: [], error: null });
  const [shuttlesState, setShuttlesState] = useState({ loading: true, items: [], error: null });
  const [tripsState, setTripsState] = useState({ loading: true, items: [], error: null });
  const [schedulesState, setSchedulesState] = useState({ loading: true, items: [], error: null });
  const [alertsState, setAlertsState] = useState({ loading: true, items: [], error: null });
  const [driversState, setDriversState] = useState({ loading: true, items: [], error: null });
  const [checkInState, setCheckInState] = useState({
    loading: true,
    activeCheckIn: null,
    history: [],
    error: null,
  });
  const [notificationsState, setNotificationsState] = useState({
    loading: true,
    unreadCount: 0,
    items: [],
    error: null,
  });

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const loadRoutes = useCallback(async () => {
    setRoutesState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await transitService.getRoutes();
      const list = data.routes || [];
      setRoutesState({ loading: false, items: list, error: null });
      if (list.length > 0) {
        const savedFav = readFavoriteCommute();
        setSelectedRouteId((prev) => {
          if (prev && list.some((r) => r._id === prev)) return prev;
          if (savedFav?.routeId && list.some((r) => r._id === savedFav.routeId)) {
            return savedFav.routeId;
          }
          return list[0]._id;
        });
      }
    } catch (err) {
      setRoutesState({ loading: false, items: [], error: extractApiError(err, 'Unable to load routes.') });
    }
  }, []);

  const loadStops = useCallback(async () => {
    setStopsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await transitService.getStops();
      setStopsState({ loading: false, items: data.stops || [], error: null });
    } catch (err) {
      setStopsState({ loading: false, items: [], error: extractApiError(err, 'Unable to load stops.') });
    }
  }, []);

  const loadShuttles = useCallback(async () => {
    setShuttlesState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await transitService.getShuttles();
      setShuttlesState({ loading: false, items: data.shuttles || [], error: null });
    } catch (err) {
      setShuttlesState({ loading: false, items: [], error: extractApiError(err, 'Unable to load shuttles.') });
    }
  }, []);

  const loadTrips = useCallback(async () => {
    setTripsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await transitService.getActiveTrips();
      setTripsState({ loading: false, items: data.trips || [], error: null });
    } catch (err) {
      setTripsState({ loading: false, items: [], error: extractApiError(err, 'Unable to load active trips.') });
    }
  }, []);

  const loadSchedules = useCallback(async () => {
    setSchedulesState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await transitService.getSchedules();
      setSchedulesState({ loading: false, items: data.schedules || [], error: null });
    } catch (err) {
      setSchedulesState({ loading: false, items: [], error: extractApiError(err, 'Unable to load schedules.') });
    }
  }, []);

  const loadAlerts = useCallback(async () => {
    setAlertsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await transitService.getAlerts();
      setAlertsState({ loading: false, items: data.alerts || [], error: null });
    } catch (err) {
      setAlertsState({ loading: false, items: [], error: extractApiError(err, 'Unable to load alerts.') });
    }
  }, []);

  const loadDrivers = useCallback(async () => {
    setDriversState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await transitService.getDriverDirectory();
      setDriversState({ loading: false, items: data.drivers || [], error: null });
    } catch (err) {
      setDriversState({ loading: false, items: [], error: extractApiError(err, 'Unable to load drivers.') });
    }
  }, []);

  const loadCheckIns = useCallback(async () => {
    setCheckInState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await transitService.getMyCheckIns();
      setCheckInState({
        loading: false,
        activeCheckIn: data.activeCheckIn || null,
        history: data.history || [],
        error: null,
      });
    } catch (err) {
      setCheckInState({
        loading: false,
        activeCheckIn: null,
        history: [],
        error: extractApiError(err, 'Unable to load check-ins.'),
      });
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    setNotificationsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await transitService.getNotifications();
      setNotificationsState({
        loading: false,
        unreadCount: data.unreadCount || 0,
        items: data.notifications || [],
        error: null,
      });
    } catch (err) {
      setNotificationsState({
        loading: false,
        unreadCount: 0,
        items: [],
        error: extractApiError(err, 'Unable to load notifications.'),
      });
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    await Promise.allSettled([
      loadRoutes(),
      loadStops(),
      loadShuttles(),
      loadTrips(),
      loadSchedules(),
      loadAlerts(),
      loadDrivers(),
      loadCheckIns(),
      loadNotifications(),
    ]);
    setLastSyncedAt(new Date());
    setRefreshing(false);
  }, [
    loadRoutes,
    loadStops,
    loadShuttles,
    loadTrips,
    loadSchedules,
    loadAlerts,
    loadDrivers,
    loadCheckIns,
    loadNotifications,
  ]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Subscribe to selected route room
  useEffect(() => {
    if (!socket || !selectedRouteId) return undefined;
    subscribeRoute(selectedRouteId);
    return () => {
      unsubscribeRoute(selectedRouteId);
    };
  }, [socket, selectedRouteId, subscribeRoute, unsubscribeRoute]);

  // Real-time Socket.IO event listeners + out-of-order guard + reconnect REST sync
  useEffect(() => {
    if (!socket) return undefined;

    const handleConnect = () => {
      if (hadConnectedOnceRef.current) {
        refreshAll();
      }
      hadConnectedOnceRef.current = true;
    };

    const handleTripStarted = ({ trip }) => {
      if (!trip?._id) return;
      setTripsState((prev) => {
        const filtered = prev.items.filter((t) => t._id !== trip._id);
        return { ...prev, loading: false, items: [trip, ...filtered] };
      });
      setLastSyncedAt(new Date());
    };

    const handleTripLocationUpdated = ({ trip }) => {
      if (!trip?._id) return;
      setTripsState((prev) => {
        const existingIdx = prev.items.findIndex((t) => t._id === trip._id);
        if (existingIdx === -1) {
          return { ...prev, loading: false, items: [trip, ...prev.items] };
        }
        const existing = prev.items[existingIdx];
        const prevMs = existing.lastLocationUpdate ? new Date(existing.lastLocationUpdate).getTime() : 0;
        const nextMs = trip.lastLocationUpdate ? new Date(trip.lastLocationUpdate).getTime() : 0;
        // Ignore stale or out-of-order updates
        if (nextMs && prevMs && nextMs < prevMs) {
          return prev;
        }
        const updated = [...prev.items];
        updated[existingIdx] = trip;
        return { ...prev, items: updated };
      });
      setLastSyncedAt(new Date());
    };

    const handleTripEnded = ({ tripId }) => {
      if (!tripId) return;
      setTripsState((prev) => ({
        ...prev,
        items: prev.items.filter((t) => t._id !== tripId),
      }));
      setLastSyncedAt(new Date());
    };

    const handleOccupancyUpdated = (payload) => {
      if (!payload?.shuttleId) return;
      if (payload.isOfficial) {
        setShuttlesState((prev) => ({
          ...prev,
          items: prev.items.map((sh) =>
            sh._id === payload.shuttleId
              ? {
                  ...sh,
                  occupancy: payload.occupancy,
                  occupancySource: payload.occupancySource,
                  occupancyUpdatedAt: payload.occupancyUpdatedAt,
                }
              : sh
          ),
        }));
        setTripsState((prev) => ({
          ...prev,
          items: prev.items.map((t) =>
            t.shuttle?._id === payload.shuttleId
              ? { ...t, shuttle: { ...t.shuttle, occupancy: payload.occupancy } }
              : t
          ),
        }));
      }
      setOccupancyRefreshTrigger((n) => n + 1);
      if (payload.isOfficial) {
        setLiveAnnouncement(`Shuttle occupancy updated to ${payload.occupancy}.`);
      }
      setLastSyncedAt(new Date());
    };

    const handleAlertCreated = ({ alert }) => {
      if (!alert?._id) return;
      setAlertsState((prev) => ({
        ...prev,
        items: [alert, ...prev.items.filter((a) => a._id !== alert._id)],
      }));
      loadNotifications();
      setLiveAnnouncement(`New ${alert.severity} alert: ${alert.title}.`);
      toast(`[${alert.severity}] ${alert.title}`);
      setLastSyncedAt(new Date());
    };

    const handleAlertResolved = ({ alert }) => {
      if (!alert?._id) return;
      setAlertsState((prev) => ({
        ...prev,
        items: prev.items.map((a) => (a._id === alert._id ? { ...a, ...alert, status: 'RESOLVED' } : a)),
      }));
      setLastSyncedAt(new Date());
    };

    const handleAlertDeleted = ({ alertId }) => {
      if (!alertId) return;
      setAlertsState((prev) => ({
        ...prev,
        items: prev.items.filter((a) => a._id !== alertId),
      }));
    };

    const handleRouteChanged = () => loadRoutes();
    const handleScheduleChanged = () => loadSchedules();
    const handleCheckInChanged = () => loadCheckIns();

    socket.on('connect', handleConnect);
    socket.on('trip:started', handleTripStarted);
    socket.on('trip:location:updated', handleTripLocationUpdated);
    socket.on('trip:ended', handleTripEnded);
    socket.on('occupancy:updated', handleOccupancyUpdated);
    socket.on('alert:created', handleAlertCreated);
    socket.on('alert:resolved', handleAlertResolved);
    socket.on('alert:deleted', handleAlertDeleted);
    socket.on('route:changed', handleRouteChanged);
    socket.on('schedule:changed', handleScheduleChanged);
    socket.on('checkin:created', handleCheckInChanged);
    socket.on('checkin:cancelled', handleCheckInChanged);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('trip:started', handleTripStarted);
      socket.off('trip:location:updated', handleTripLocationUpdated);
      socket.off('trip:ended', handleTripEnded);
      socket.off('occupancy:updated', handleOccupancyUpdated);
      socket.off('alert:created', handleAlertCreated);
      socket.off('alert:resolved', handleAlertResolved);
      socket.off('alert:deleted', handleAlertDeleted);
      socket.off('route:changed', handleRouteChanged);
      socket.off('schedule:changed', handleScheduleChanged);
      socket.off('checkin:created', handleCheckInChanged);
      socket.off('checkin:cancelled', handleCheckInChanged);
    };
  }, [socket, refreshAll, loadNotifications, loadRoutes, loadSchedules, loadCheckIns]);

  const selectedRoute = useMemo(
    () => routesState.items.find((r) => r._id === selectedRouteId) || routesState.items[0] || null,
    [routesState.items, selectedRouteId]
  );

  // Sync default stop (prefer pinned favorite stop if matching route)
  useEffect(() => {
    if (!selectedRoute) return;
    const ordered = getRouteOrderedStops(selectedRoute);
    if (ordered.length > 0 && !ordered.some((entry) => entry.stop?._id === selectedStopId)) {
      const favStopMatch =
        favoriteCommute?.routeId === selectedRoute._id &&
        ordered.find((entry) => entry.stop?._id === favoriteCommute.stopId);
      setSelectedStopId(favStopMatch ? favStopMatch.stop._id : ordered[0].stop._id);
    }
  }, [selectedRoute, selectedStopId, favoriteCommute]);

  const activeRouteAlerts = useMemo(
    () =>
      alertsState.items.filter(
        (a) =>
          a.status === 'ACTIVE' &&
          (!a.affectedRoute || !selectedRoute || a.affectedRoute?._id === selectedRoute._id || a.severity === 'CRITICAL')
      ),
    [alertsState.items, selectedRoute]
  );

  const handleQuickCheckIn = async (routeId, stopId) => {
    setSelectedRouteId(routeId);
    setSelectedStopId(stopId);

    if (checkInState.activeCheckIn && getRemainingSeconds(checkInState.activeCheckIn.expiresAt) > 0) {
      toast('You already have an active check-in. Manage or cancel it below.');
      setActiveTab('check-in');
      return;
    }

    try {
      const res = await transitService.createCheckIn({ routeId, stopId });
      toast.success(res.message || 'Checked in at stop.');
      await loadCheckIns();
      setActiveTab('check-in');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not complete stop check-in.'));
      setActiveTab('check-in');
    }
  };

  const activeCheckInRemaining = checkInState.activeCheckIn
    ? getRemainingSeconds(checkInState.activeCheckIn.expiresAt)
    : 0;

  const selectedStop = useMemo(() => {
    const ordered = getRouteOrderedStops(selectedRoute);
    return ordered.find((e) => e.stop?._id === selectedStopId)?.stop || ordered[0]?.stop || null;
  }, [selectedRoute, selectedStopId]);

  const routeActiveTrip = useMemo(
    () => tripsState.items.find((t) => !selectedRoute || t.route?._id === selectedRoute._id) || null,
    [tripsState.items, selectedRoute]
  );

  const routeShuttle = useMemo(
    () =>
      routeActiveTrip?.shuttle ||
      shuttlesState.items.find(
        (s) => (s.assignedRoute?._id || s.assignedRoute) === selectedRoute?._id
      ) ||
      null,
    [routeActiveTrip, shuttlesState.items, selectedRoute]
  );

  const nextScheduled = useMemo(
    () => getNextScheduledDeparture(schedulesState.items, selectedRoute?._id),
    [schedulesState.items, selectedRoute]
  );

  const isFavoriteSelected = Boolean(
    favoriteCommute &&
      selectedRoute &&
      favoriteCommute.routeId === selectedRoute._id &&
      (!selectedStop || !favoriteCommute.stopId || favoriteCommute.stopId === selectedStop._id)
  );

  const handleToggleFavorite = () => {
    if (!selectedRoute) return;
    if (isFavoriteSelected) {
      try {
        localStorage.removeItem(FAV_COMMUTE_KEY);
      } catch {
        // ignore
      }
      setFavoriteCommute(null);
      toast.success('Removed pinned home commute.');
      return;
    }

    const payload = {
      routeId: selectedRoute._id,
      routeCode: selectedRoute.code,
      stopId: selectedStop?._id || null,
      stopName: selectedStop?.name || null,
    };
    try {
      localStorage.setItem(FAV_COMMUTE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
    setFavoriteCommute(payload);
    toast.success(`Pinned ${selectedStop?.name || selectedRoute.code} as your home commute!`);
  };

  const handleFindNearestStop = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    setLocatingNearest(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let best = null;
        for (const route of routesState.items) {
          for (const entry of getRouteOrderedStops(route)) {
            const st = entry.stop;
            if (typeof st?.lat !== 'number' || typeof st?.lng !== 'number') continue;
            const distKm = getDistanceKm(latitude, longitude, st.lat, st.lng);
            if (!best || distKm < best.distKm) {
              best = { route, stop: st, distKm };
            }
          }
        }
        setLocatingNearest(false);
        if (!best) {
          toast.error('No stop coordinates available.');
          return;
        }
        setSelectedRouteId(best.route._id);
        setSelectedStopId(best.stop._id);
        setNearestInfo({
          stopName: best.stop.name,
          routeCode: best.route.code,
          distKm: best.distKm,
        });
        toast.success(`Nearest stop: ${best.stop.name} (${best.distKm.toFixed(1)} km away)`);
      },
      (err) => {
        setLocatingNearest(false);
        toast.error(err.message || 'Unable to access your current location.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const modeInfo = getTrackingModeInfo(routeActiveTrip);

  return (
    <div className="container py-4">
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
      {/* Top Student Commute Hero Banner */}
      <div className="cs-dash-hero p-3 p-md-4 mb-3">
        <div className="position-relative z-1">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div className="d-flex align-items-center gap-3">
              <div className="cs-dash-hero-icon d-inline-flex align-items-center justify-content-center flex-shrink-0">
                <Bus size={22} aria-hidden="true" />
              </div>
              <div>
                <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <h1 className="h4 fw-bold mb-0 text-white">Student Commute Hub</h1>
                  <span className="badge rounded-pill cs-pill-teal">{user?.role || 'STUDENT'}</span>
                </div>
                <p className="small cs-dash-hero-sub mb-0">
                  Welcome, <strong className="text-white">{user?.name}</strong>
                  {user?.registrationNumber ? ` (${user.registrationNumber})` : ''} •{' '}
                  {lastSyncedAt ? `Last synced at ${formatShortTime(lastSyncedAt)}` : 'Syncing data...'}
                </p>
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              <StatusBadge
                status={
                  connectionStatus === 'connected'
                    ? 'LIVE_GPS'
                    : connectionStatus === 'reconnecting' || connectionStatus === 'connecting'
                    ? 'WARNING'
                    : 'IDLE'
                }
                labelOverride={
                  connectionStatus === 'connected'
                    ? 'Live Socket Connected'
                    : connectionStatus === 'reconnecting'
                    ? 'Reconnecting (REST Active)'
                    : 'REST Fallback'
                }
              />
              {activeCheckInRemaining > 0 && (
                <button
                  type="button"
                  className="btn btn-sm cs-btn-primary cs-btn-touch px-3"
                  onClick={() => setActiveTab('check-in')}
                >
                  <MapPin size={15} aria-hidden="true" />
                  <span>
                    Waiting: {checkInState.activeCheckIn.stop?.code || 'Stop'} (
                    {formatCountdown(activeCheckInRemaining)})
                  </span>
                </button>
              )}

              <button
                type="button"
                className="btn btn-sm btn-outline-light-soft cs-btn-touch px-3"
                onClick={handleFindNearestStop}
                disabled={locatingNearest || routesState.loading}
                title="Locate closest shuttle stop using your location"
              >
                <LocateFixed size={15} className={locatingNearest ? 'cs-spin' : ''} aria-hidden="true" />
                <span>{locatingNearest ? 'Locating...' : 'Nearest Stop'}</span>
              </button>

              <button
                type="button"
                className={`btn btn-sm cs-btn-touch px-3 ${isFavoriteSelected ? 'cs-btn-amber' : 'btn-outline-light-soft'}`}
                onClick={handleToggleFavorite}
                disabled={!selectedRoute}
                title="Pin current corridor and stop as your default home commute"
              >
                <Star size={15} fill={isFavoriteSelected ? 'currentColor' : 'none'} aria-hidden="true" />
                <span>{isFavoriteSelected ? 'Pinned Stop' : 'Pin Home Stop'}</span>
              </button>

              <button
                type="button"
                className="btn btn-sm btn-outline-light-soft cs-btn-touch px-3"
                onClick={refreshAll}
                disabled={refreshing}
              >
                <RefreshCw
                  size={15}
                  className={refreshing ? 'cs-spin' : ''}
                  aria-hidden="true"
                />
                <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            </div>
          </div>

          {/* Glassmorphic Commute Summary KPI Strip */}
          <div className="row g-2 g-md-3 mt-3 pt-3 cs-hero-stats-bar">
            <div className="col-12 col-sm-6 col-lg-3">
              <div className="p-2 px-3 cs-dash-kpi h-100">
                <div className="small cs-dash-hero-sub">Active Corridor</div>
                <div className="fw-bold small text-white text-truncate">
                  {selectedRoute ? `${selectedRoute.code} (${selectedRoute.direction === 'FROM_IST' ? 'From IST' : 'To IST'})` : 'Loading...'}
                </div>
                {nearestInfo && (
                  <div className="small text-info cs-brand-subtitle">
                    Nearest: {nearestInfo.stopName} ({nearestInfo.distKm.toFixed(1)} km)
                  </div>
                )}
              </div>
            </div>

            <div className="col-12 col-sm-6 col-lg-3">
              <div className="p-2 px-3 cs-dash-kpi h-100">
                <div className="small cs-dash-hero-sub">Shuttle Status</div>
                <div className="mt-1">
                  <StatusBadge status={modeInfo.badgeStatus} labelOverride={modeInfo.label} />
                </div>
                {!routeActiveTrip && nextScheduled?.schedule?.departureTime && (
                  <div className="small cs-dash-hero-sub mt-1 cs-brand-subtitle">
                    Next shift: {nextScheduled.schedule.departureTime}
                  </div>
                )}
              </div>
            </div>

            <div className="col-12 col-sm-6 col-lg-3">
              <div className="p-2 px-3 cs-dash-kpi h-100">
                <div className="small cs-dash-hero-sub">Seat Availability</div>
                <div className="mt-1">
                  <StatusBadge status={routeShuttle?.occupancy || 'EMPTY'} />
                </div>
                <div className="small cs-dash-hero-sub mt-1 cs-brand-subtitle">
                  {routeShuttle?.busNumber || 'Route Shuttle'}
                </div>
              </div>
            </div>

            <div className="col-12 col-sm-6 col-lg-3">
              <div className="p-2 px-3 cs-dash-kpi h-100">
                <div className="small cs-dash-hero-sub">Route Alerts</div>
                <div className={`fw-bold small mt-1 ${activeRouteAlerts.length > 0 ? 'text-warning' : 'text-info'}`}>
                  {activeRouteAlerts.length > 0 ? `${activeRouteAlerts.length} Active Notice(s)` : 'Corridor Clear'}
                </div>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none text-info cs-brand-subtitle"
                  onClick={() => setActiveTab('alerts')}
                >
                  Open Alerts &amp; Inbox
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-3">

        {/* Offline / Stale Warning */}
        {!isOnline && (
          <div
            className="mt-3 p-2 px-3 rounded small d-flex align-items-center gap-2"
            style={{
              backgroundColor: 'var(--cs-warning-bg)',
              color: 'var(--cs-warning)',
              border: '1px solid currentColor',
            }}
            role="status"
          >
            <WifiOff size={16} aria-hidden="true" />
            <span>
              You appear to be offline. Displayed shuttle data may be stale until connectivity
              returns.
            </span>
          </div>
        )}

        {/* Active Alert Banner */}
        {activeRouteAlerts.length > 0 && (
          <div
            className="mt-3 p-2 px-3 rounded small d-flex flex-wrap align-items-center justify-content-between gap-2"
            style={{
              backgroundColor:
                activeRouteAlerts[0].severity === 'CRITICAL'
                  ? 'var(--cs-danger-bg)'
                  : 'var(--cs-warning-bg)',
              color:
                activeRouteAlerts[0].severity === 'CRITICAL'
                  ? 'var(--cs-danger)'
                  : 'var(--cs-warning)',
              border: '1px solid currentColor',
            }}
            role="status"
            aria-live="polite"
          >
            <div className="d-flex align-items-center gap-2">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>
                <strong>
                  [{activeRouteAlerts[0].severity}] {activeRouteAlerts[0].title}:
                </strong>{' '}
                {activeRouteAlerts[0].message}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-sm cs-btn-primary py-1 px-2"
              onClick={() => setActiveTab('alerts')}
            >
              View Alerts ({activeRouteAlerts.length})
            </button>
          </div>
        )}
      </div>

      {/* Section Navigation Tabs */}
      <nav className="cs-tab-strip mb-3" aria-label="Student commute sections">
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          const badgeCount =
            id === 'alerts'
              ? notificationsState.unreadCount
              : id === 'check-in' && activeCheckInRemaining > 0
              ? 1
              : 0;
          return (
            <button
              key={id}
              type="button"
              className={`cs-tab-btn ${active ? 'active' : ''}`}
              onClick={() => setActiveTab(id)}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
              {badgeCount > 0 && (
                <span className="badge rounded-pill text-bg-danger">{badgeCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Section Content */}
      {activeTab === 'overview' && (
        <div className="d-flex flex-column gap-3">
          <StudentMapSection
            routes={routesState.items}
            selectedRouteId={selectedRoute?._id || ''}
            onSelectRoute={(id) => setSelectedRouteId(id)}
            selectedStopId={selectedStopId}
            onSelectStop={(id) => setSelectedStopId(id)}
            activeTrips={tripsState.items}
            loading={routesState.loading}
            error={routesState.error}
            onRetry={loadRoutes}
            onQuickCheckIn={handleQuickCheckIn}
          />
          <EtaOverviewCards
            selectedRoute={selectedRoute}
            activeTrips={tripsState.items}
            schedules={schedulesState.items}
            loading={tripsState.loading && routesState.loading}
            error={tripsState.error}
            onRetry={loadTrips}
          />
        </div>
      )}

      {activeTab === 'book-seat' && (
        <SeatBookingPanel
          routes={routesState.items}
          shuttles={shuttlesState.items}
          schedules={schedulesState.items}
          selectedRouteId={selectedRoute?._id || ''}
        />
      )}

      {activeTab === 'seat-alert' && (
        <SeatAlertPanel
          shuttles={shuttlesState.items}
          selectedRouteId={selectedRoute?._id || ''}
          loadingShuttles={shuttlesState.loading}
          errorShuttles={shuttlesState.error}
          onRetryShuttles={loadShuttles}
          onOccupancyUpdated={loadShuttles}
          refreshTrigger={occupancyRefreshTrigger}
        />
      )}

      {activeTab === 'schedules' && (
        <ScheduleSection
          schedules={schedulesState.items}
          routes={routesState.items}
          stops={stopsState.items}
          loading={schedulesState.loading}
          error={schedulesState.error}
          onRetry={loadSchedules}
        />
      )}

      {activeTab === 'check-in' && (
        <StopCheckInPanel
          routes={routesState.items}
          selectedRouteId={selectedRoute?._id || ''}
          selectedStopId={selectedStopId}
          checkInState={checkInState}
          onRefreshCheckIns={loadCheckIns}
        />
      )}

      {activeTab === 'drivers' && (
        <DriverDirectorySection
          drivers={driversState.items}
          loading={driversState.loading}
          error={driversState.error}
          onRetry={loadDrivers}
        />
      )}

      {activeTab === 'alerts' && (
        <AlertsNotificationsPanel
          alerts={alertsState.items}
          loadingAlerts={alertsState.loading}
          errorAlerts={alertsState.error}
          onRetryAlerts={loadAlerts}
          notificationsState={notificationsState}
          onRefreshNotifications={loadNotifications}
        />
      )}
    </div>
  );
}
