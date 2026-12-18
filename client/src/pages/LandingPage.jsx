import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Bus,
  ChevronRight,
  Clock,
  Compass,
  MapPin,
  Navigation,
  Radio,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { getRoleHomePath, useAuth } from '../context/AuthContext';
import { transitService } from '../services/transitService';
import { extractApiError } from '../services/api';
import { getRouteOrderedStops } from '../utils/transitUtils';
import { SITE_CONFIG } from '../siteConfig';
import LoadingSkeleton from '../components/ui/LoadingSkeleton';
import StateMessage from '../components/ui/StateMessage';

const FEATURE_ICONS = {
  map: Navigation,
  seats: Users,
  shifts: Clock,
  alerts: BellRing,
};

const STEP_ICONS = {
  pick: Compass,
  checkin: MapPin,
  board: ShieldCheck,
};

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [routesState, setRoutesState] = useState({ loading: true, routes: [], error: null });
  const [activeTripCount, setActiveTripCount] = useState(0);
  const [directionFilter, setDirectionFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRouteId, setExpandedRouteId] = useState(null);

  const loadRoutes = async () => {
    setRoutesState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [routesRes, tripsRes] = await Promise.allSettled([
        transitService.getRoutes(),
        transitService.getActiveTrips(),
      ]);

      if (routesRes.status === 'fulfilled') {
        const list = routesRes.value.routes || [];
        setRoutesState({ loading: false, routes: list, error: null });
        if (list.length > 0) {
          setExpandedRouteId((prev) => prev || list[0]._id);
        }
      } else {
        throw routesRes.reason;
      }

      if (tripsRes.status === 'fulfilled') {
        setActiveTripCount((tripsRes.value.trips || []).length);
      }
    } catch (err) {
      setRoutesState({
        loading: false,
        routes: [],
        error: extractApiError(err, 'Unable to load route preview.'),
      });
    }
  };

  useEffect(() => {
    loadRoutes();
  }, []);

  const filteredRoutes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return routesState.routes.filter((route) => {
      if (directionFilter !== 'ALL' && route.direction !== directionFilter) {
        return false;
      }
      if (!q) return true;
      const stopMatch = (route.stops || []).some((entry) =>
        entry.stop?.name?.toLowerCase().includes(q)
      );
      return (
        route.name?.toLowerCase().includes(q) ||
        route.code?.toLowerCase().includes(q) ||
        stopMatch
      );
    });
  }, [routesState.routes, directionFilter, searchTerm]);

  const { hero, featuresSection, howItWorks } = SITE_CONFIG;

  return (
    <div className="py-4 py-md-5">
      {/* Photorealistic Hero Section */}
      <section className="container mb-4 mb-md-5">
        <div className="cs-hero-shell p-3 p-sm-4 p-lg-5">
          <img
            src={hero.imagePath}
            alt={hero.imageAlt}
            className="cs-hero-photo"
          />
          <div className="cs-hero-scrim" aria-hidden="true" />

          <div className="position-relative z-1">
            <div className="row align-items-center g-4 g-lg-5">
              <div className="col-lg-6 text-white">
                <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                  <span className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill small fw-semibold cs-pill-teal">
                    <Radio size={14} aria-hidden="true" />
                    <span>{hero.badge}</span>
                  </span>

                  {activeTripCount > 0 && (
                    <span className="d-inline-flex align-items-center gap-1 px-3 py-1 rounded-pill small fw-semibold cs-pill-amber">
                      <Bus size={13} aria-hidden="true" />
                      <span>{activeTripCount} Shuttle Live Now</span>
                    </span>
                  )}
                </div>

                <h1 className="cs-hero-title fw-bold mb-3 cs-heading text-white">
                  {hero.titlePrefix}{' '}
                  <span className="text-info">{hero.titleHighlight}</span>
                </h1>

                <p className="mb-4 cs-hero-subtitle">{hero.subtitle}</p>

                <div className="d-flex flex-wrap gap-2 gap-sm-3 mb-4">
                  {isAuthenticated ? (
                    <Link
                      to={getRoleHomePath(user.role)}
                      className="btn cs-btn-primary cs-btn-touch px-4 flex-grow-1 flex-sm-grow-0"
                    >
                      <span>
                        Open {user.role === 'ADMIN' ? 'Admin' : user.role === 'DRIVER' ? 'Driver' : 'Student'} Hub
                      </span>
                      <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/register"
                        className="btn cs-btn-primary cs-btn-touch px-4 flex-grow-1 flex-sm-grow-0"
                      >
                        <span>{hero.primaryButton}</span>
                        <ArrowRight size={18} aria-hidden="true" />
                      </Link>
                      <Link
                        to="/login"
                        className="btn cs-btn-amber cs-btn-touch px-4 flex-grow-1 flex-sm-grow-0"
                      >
                        <span>{hero.secondaryButton}</span>
                      </Link>
                    </>
                  )}
                </div>

                <div className="d-flex flex-wrap gap-4 pt-3 cs-hero-stats-bar">
                  <div className="d-flex align-items-center gap-2 small">
                    <Bus size={16} className="text-info" aria-hidden="true" />
                    <span className="fw-semibold">{routesState.routes.length || 4} Active Corridors</span>
                  </div>
                  <div className="d-flex align-items-center gap-2 small">
                    <Users size={16} className="text-warning" aria-hidden="true" />
                    <span className="fw-semibold">Live Seat Alerts</span>
                  </div>
                  <div className="d-flex align-items-center gap-2 small">
                    <Clock size={16} className="text-info" aria-hidden="true" />
                    <span className="fw-semibold">Morning &amp; Afternoon Shifts</span>
                  </div>
                </div>
              </div>

              {/* Interactive Route Finder Card */}
              <div className="col-lg-6">
                <div className="cs-glass-panel p-3 p-md-4">
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                    <div className="d-flex align-items-center gap-2">
                      <MapPin size={18} className="text-warning" aria-hidden="true" />
                      <h2 className="h6 fw-bold mb-0 text-white">Interactive Route Finder</h2>
                    </div>
                    <div className="d-inline-flex gap-1" role="group" aria-label="Filter direction">
                      {[
                        { id: 'ALL', label: 'All' },
                        { id: 'TO_IST', label: 'To IST' },
                        { id: 'FROM_IST', label: 'From IST' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDirectionFilter(opt.id)}
                          className={`btn btn-sm rounded-pill px-2 py-1 cs-filter-pill ${
                            directionFilter === opt.id ? 'active' : ''
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quick Stop / Corridor Search */}
                  <div className="input-group input-group-sm mb-3">
                    <span className="input-group-text cs-hero-input-addon">
                      <Search size={14} aria-hidden="true" />
                    </span>
                    <input
                      type="search"
                      className="form-control cs-hero-search"
                      placeholder="Search stop (e.g. Faizabad, Koral, Saddar)..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      aria-label="Search stops or corridors"
                    />
                  </div>

                  {routesState.loading && <LoadingSkeleton lines={3} />}

                  {!routesState.loading && routesState.error && (
                    <StateMessage
                      variant="error"
                      title="Routes unavailable"
                      message={routesState.error}
                      onRetry={loadRoutes}
                    />
                  )}

                  {!routesState.loading && !routesState.error && filteredRoutes.length === 0 && (
                    <div className="text-center py-3 small cs-route-meta">
                      No corridors match your search.
                    </div>
                  )}

                  {!routesState.loading && !routesState.error && filteredRoutes.length > 0 && (
                    <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
                      {filteredRoutes.slice(0, 4).map((route) => {
                        const isFromIst = route.direction === 'FROM_IST';
                        const isExpanded = expandedRouteId === route._id;
                        const orderedStops = getRouteOrderedStops(route);

                        return (
                          <li key={route._id} className="cs-route-row p-2 px-3">
                            <button
                              type="button"
                              onClick={() => setExpandedRouteId(isExpanded ? null : route._id)}
                              className="w-100 border-0 bg-transparent p-0 text-start d-flex justify-content-between align-items-center gap-2"
                              aria-expanded={isExpanded}
                            >
                              <div className="min-w-0">
                                <div className="fw-semibold small text-white text-truncate">{route.name}</div>
                                <div className="cs-route-meta">
                                  {route.code} • {route.stops?.length || 0} stops • ~{route.estimatedDurationMinutes} min
                                </div>
                              </div>
                              <span
                                className={`badge rounded-pill flex-shrink-0 ${
                                  isFromIst ? 'cs-pill-amber' : 'cs-pill-teal'
                                }`}
                              >
                                {isFromIst ? 'From IST' : 'To IST'}
                              </span>
                            </button>

                            {isExpanded && orderedStops.length > 0 && (
                              <div className="mt-2 pt-2 d-flex flex-wrap align-items-center gap-1 cs-stop-chain">
                                {orderedStops.map((entry, idx) => (
                                  <span
                                    key={`${route._id}-${entry.stop?._id || idx}`}
                                    className="d-inline-flex align-items-center gap-1"
                                  >
                                    <span
                                      className={`px-2 py-0 rounded-pill cs-stop-chip ${
                                        entry.stop?.isCampusStop ? 'cs-stop-chip-campus' : ''
                                      }`}
                                    >
                                      {entry.stop?.name || `Stop ${idx + 1}`}
                                    </span>
                                    {idx < orderedStops.length - 1 && (
                                      <ChevronRight size={11} className="text-secondary" aria-hidden="true" />
                                    )}
                                  </span>
                                ))}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="container mb-5" aria-labelledby="features-heading">
        <div className="mb-4">
          <span className="text-uppercase fw-bold small cs-eyebrow">
            {featuresSection.eyebrow}
          </span>
          <h2 id="features-heading" className="h3 fw-bold mb-0 mt-1">
            {featuresSection.heading}
          </h2>
        </div>

        <div className="row g-3 g-md-4">
          {featuresSection.items.map(({ key, title, desc, tone }) => {
            const Icon = FEATURE_ICONS[key] || Navigation;
            return (
              <div key={title} className="col-sm-6 col-lg-3">
                <article className="cs-card cs-card-interactive p-4 h-100">
                  <div
                    className={`d-inline-flex align-items-center justify-content-center rounded-3 mb-3 cs-feature-icon cs-tone-${tone}`}
                  >
                    <Icon size={22} aria-hidden="true" />
                  </div>
                  <h3 className="h6 fw-bold mb-2">{title}</h3>
                  <p className="small cs-text-muted mb-0">{desc}</p>
                </article>
              </div>
            );
          })}
        </div>
      </section>

      {/* Visual Commute Experience Section */}
      <section className="container" aria-labelledby="how-it-works-heading">
        <div className="cs-card p-3 p-md-4 p-lg-5">
          <div className="row align-items-center g-4 g-lg-5">
            <div className="col-lg-6">
              <div className="cs-photo-frame cs-showcase-photo position-relative">
                <img src={howItWorks.imagePath} alt={howItWorks.imageAlt} />
                <div className="position-absolute bottom-0 start-0 m-3 px-3 py-2 rounded-3 d-inline-flex align-items-center gap-2 small fw-semibold text-white cs-showcase-caption">
                  <span className="rounded-circle cs-live-dot" aria-hidden="true" />
                  <span>{howItWorks.imageBadge}</span>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <span className="text-uppercase fw-bold small cs-eyebrow-amber">
                {howItWorks.eyebrow}
              </span>
              <h2 id="how-it-works-heading" className="h3 fw-bold mt-1 mb-4">
                {howItWorks.heading}
              </h2>

              <div className="d-flex flex-column gap-3">
                {howItWorks.steps.map(({ num, key, title, desc, tone }) => {
                  const Icon = STEP_ICONS[key] || Compass;
                  return (
                    <div
                      key={num}
                      className="d-flex align-items-start gap-3 p-3 rounded-3 cs-step-card"
                    >
                      <div
                        className={`d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0 cs-step-icon cs-tone-${tone}`}
                      >
                        <Icon size={20} aria-hidden="true" />
                      </div>
                      <div>
                        <div className="fw-bold small mb-1">
                          <span className={tone === 'amber' ? 'text-warning' : 'text-info'}>
                            {num}.
                          </span>{' '}
                          {title}
                        </div>
                        <p className="small cs-text-muted mb-0">{desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
