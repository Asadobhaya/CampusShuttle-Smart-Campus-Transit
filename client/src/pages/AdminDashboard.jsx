import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bus,
  LayoutDashboard,
  Receipt,
  RefreshCw,
  Route as RouteIcon,
  Shield,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { adminService } from '../services/adminService';
import { transitService } from '../services/transitService';
import { extractApiError } from '../services/api';
import StatusBadge from '../components/ui/StatusBadge';
import AdminOverviewPanel from '../components/admin/AdminOverviewPanel';
import AdminRoutesStopsPanel from '../components/admin/AdminRoutesStopsPanel';
import AdminFleetSchedulesPanel from '../components/admin/AdminFleetSchedulesPanel';
import AdminUsersPanel from '../components/admin/AdminUsersPanel';
import AdminDelayLogsPanel from '../components/admin/AdminDelayLogsPanel';
import AdminBookingsPanel from '../components/admin/AdminBookingsPanel';
import { formatShortTime } from '../utils/transitUtils';

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview & Sim', Icon: LayoutDashboard },
  { id: 'routes', label: 'Routes & Stops', Icon: RouteIcon },
  { id: 'fleet', label: 'Shuttles & Shifts', Icon: Bus },
  { id: 'users', label: 'Users & Approvals', Icon: Users },
  { id: 'bookings', label: 'Bookings & Invoices', Icon: Receipt },
  { id: 'logs', label: 'Alerts & CSV Logs', Icon: AlertTriangle },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const { socket, connectionStatus } = useSocket();
  const [activeTab, setActiveTab] = useState('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const [statsState, setStatsState] = useState({ loading: true, stats: null, error: null });
  const [usersState, setUsersState] = useState({ loading: true, items: [], error: null });
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);
  const [shuttles, setShuttles] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [activeTrips, setActiveTrips] = useState([]);
  const [simulations, setSimulations] = useState([]);

  const loadStats = useCallback(async () => {
    setStatsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await adminService.getStats();
      setStatsState({ loading: false, stats: res.stats, error: null });
    } catch (err) {
      setStatsState({
        loading: false,
        stats: null,
        error: extractApiError(err, 'Unable to load admin stats.'),
      });
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setUsersState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await adminService.listUsers();
      setUsersState({ loading: false, items: res.users || [], error: null });
    } catch (err) {
      setUsersState({
        loading: false,
        items: [],
        error: extractApiError(err, 'Unable to load users.'),
      });
    }
  }, []);

  const loadTransitEntities = useCallback(async () => {
    const [routesRes, stopsRes, shuttlesRes, schedulesRes, tripsRes, simRes] = await Promise.allSettled([
      transitService.getRoutes({ activeOnly: 'false' }),
      transitService.getStops({ activeOnly: 'false' }),
      transitService.getShuttles({ activeOnly: 'false' }),
      transitService.getSchedules({ activeOnly: 'false' }),
      transitService.getActiveTrips(),
      adminService.getSimulationStatus(),
    ]);

    if (routesRes.status === 'fulfilled') setRoutes(routesRes.value.routes || []);
    if (stopsRes.status === 'fulfilled') setStops(stopsRes.value.stops || []);
    if (shuttlesRes.status === 'fulfilled') setShuttles(shuttlesRes.value.shuttles || []);
    if (schedulesRes.status === 'fulfilled') setSchedules(schedulesRes.value.schedules || []);
    if (tripsRes.status === 'fulfilled') setActiveTrips(tripsRes.value.trips || []);
    if (simRes.status === 'fulfilled') setSimulations(simRes.value.simulations || []);
  }, []);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    await Promise.allSettled([loadStats(), loadUsers(), loadTransitEntities()]);
    setLastSyncedAt(new Date());
    setRefreshing(false);
  }, [loadStats, loadUsers, loadTransitEntities]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Real-time Socket.IO updates for admin fleet/simulation/alerts
  useEffect(() => {
    if (!socket) return undefined;

    const onSimState = ({ simulations: list }) => {
      if (Array.isArray(list)) setSimulations(list);
    };
    const onTripUpdate = ({ trip }) => {
      if (!trip?._id) return;
      setActiveTrips((prev) => [trip, ...prev.filter((t) => t._id !== trip._id)]);
      setLastSyncedAt(new Date());
    };
    const onTripEnded = ({ tripId }) => {
      if (!tripId) return;
      setActiveTrips((prev) => prev.filter((t) => t._id !== tripId));
      loadStats();
    };
    const onStatsRefresh = () => loadStats();

    socket.on('simulation:state', onSimState);
    socket.on('trip:started', onTripUpdate);
    socket.on('trip:location:updated', onTripUpdate);
    socket.on('trip:ended', onTripEnded);
    socket.on('alert:created', onStatsRefresh);
    socket.on('alert:resolved', onStatsRefresh);
    socket.on('checkin:created', onStatsRefresh);
    socket.on('checkin:cancelled', onStatsRefresh);

    return () => {
      socket.off('simulation:state', onSimState);
      socket.off('trip:started', onTripUpdate);
      socket.off('trip:location:updated', onTripUpdate);
      socket.off('trip:ended', onTripEnded);
      socket.off('alert:created', onStatsRefresh);
      socket.off('alert:resolved', onStatsRefresh);
      socket.off('checkin:created', onStatsRefresh);
      socket.off('checkin:cancelled', onStatsRefresh);
    };
  }, [socket, loadStats]);

  const pendingDriversCount = usersState.items.filter(
    (u) => u.role === 'DRIVER' && u.driverApprovalStatus === 'PENDING'
  ).length;

  return (
    <div className="container py-4">
      {/* Admin Hero Banner */}
      <div className="cs-dash-hero p-3 p-md-4 mb-3">
        <div className="position-relative z-1 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <div className="cs-dash-hero-icon d-inline-flex align-items-center justify-content-center flex-shrink-0">
              <Shield size={22} aria-hidden="true" />
            </div>
            <div>
              <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                <h1 className="h4 fw-bold mb-0 text-white">Transport Administrator Console</h1>
                <span className="badge rounded-pill cs-pill-amber">ADMIN</span>
              </div>
              <p className="small cs-dash-hero-sub mb-0">
                Signed in as <strong className="text-white">{user?.name}</strong> ({user?.email}) •{' '}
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
              onClick={refreshAll}
              disabled={refreshing}
            >
              <RefreshCw size={15} className={refreshing ? 'cs-spin' : ''} aria-hidden="true" />
              <span>{refreshing ? 'Refreshing...' : 'Refresh All'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="cs-tab-strip mb-3" aria-label="Administrator management sections">
        {ADMIN_TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          const badgeCount = id === 'users' ? pendingDriversCount : 0;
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
                <span className="badge rounded-pill text-bg-warning">{badgeCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Section */}
      {activeTab === 'overview' && (
        <AdminOverviewPanel
          stats={statsState.stats}
          loadingStats={statsState.loading}
          errorStats={statsState.error}
          onRetryStats={loadStats}
          routes={routes}
          shuttles={shuttles}
          activeTrips={activeTrips}
          simulations={simulations}
          onRefreshAll={refreshAll}
          onJumpTab={setActiveTab}
        />
      )}

      {activeTab === 'routes' && (
        <AdminRoutesStopsPanel
          stops={stops}
          routes={routes}
          onChanged={refreshAll}
        />
      )}

      {activeTab === 'fleet' && (
        <AdminFleetSchedulesPanel
          shuttles={shuttles}
          schedules={schedules}
          routes={routes}
          users={usersState.items}
          onChanged={refreshAll}
        />
      )}

      {activeTab === 'users' && (
        <AdminUsersPanel
          users={usersState.items}
          shuttles={shuttles}
          routes={routes}
          loading={usersState.loading}
          error={usersState.error}
          onRetry={loadUsers}
          onChanged={refreshAll}
        />
      )}

      {activeTab === 'bookings' && <AdminBookingsPanel />}

      {activeTab === 'logs' && (
        <AdminDelayLogsPanel
          routes={routes}
          shuttles={shuttles}
          onAlertsChanged={refreshAll}
        />
      )}
    </div>
  );
}
