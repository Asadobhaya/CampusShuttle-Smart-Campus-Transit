import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Bus,
  Clock,
  Compass,
  MapPin,
  Navigation,
  Radio,
  Users,
} from 'lucide-react';
import { getRoleHomePath, useAuth } from '../context/AuthContext';
import { transitService } from '../services/transitService';
import { extractApiError } from '../services/api';
import { SITE_CONFIG, SHUTTLE_HOTSPOTS } from '../siteConfig';
import StudentMapSection from '../components/student/StudentMapSection';
import OccupancyGauge from '../components/student/OccupancyGauge';
import StatusBadge from '../components/ui/StatusBadge';
import { getRouteOrderedStops, getTrackingModeInfo } from '../utils/transitUtils';

const FEATURE_ICONS = {
  map: Navigation,
  etas: Clock,
  seats: Users,
  shifts: BellRing,
};

const LANDING_SECTIONS = [
  { id: 'section-hero', label: 'Overview' },
  { id: 'section-features', label: 'Features' },
  { id: 'section-showcase', label: 'Live Map' },
  { id: 'section-cta', label: 'Get Started' },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  const [activeSectionId, setActiveSectionId] = useState('section-hero');
  const [activeHighlightId, setActiveHighlightId] = useState(SHUTTLE_HOTSPOTS[0].id);
  const [activeFeatureKey, setActiveFeatureKey] = useState(SITE_CONFIG.featuresSection.items[0].key);

  const [routesState, setRoutesState] = useState({ loading: true, routes: [], error: null });
  const [shuttles, setShuttles] = useState([]);
  const [activeTrips, setActiveTrips] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [selectedStopId, setSelectedStopId] = useState('');

  const loadTransitData = async () => {
    setRoutesState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [routesRes, shuttlesRes, tripsRes] = await Promise.allSettled([
        transitService.getRoutes(),
        transitService.getShuttles(),
        transitService.getActiveTrips(),
      ]);

      if (routesRes.status === 'fulfilled') {
        const list = routesRes.value.routes || [];
        setRoutesState({ loading: false, routes: list, error: null });
        if (list.length > 0) {
          setSelectedRouteId((prev) => (list.some((r) => r._id === prev) ? prev : list[0]._id));
        }
      } else {
        throw routesRes.reason;
      }

      if (shuttlesRes.status === 'fulfilled') {
        setShuttles(shuttlesRes.value.shuttles || []);
      }
      if (tripsRes.status === 'fulfilled') {
        setActiveTrips(tripsRes.value.trips || []);
      }
    } catch (err) {
      setRoutesState({
        loading: false,
        routes: [],
        error: extractApiError(err, 'Unable to load corridor data.'),
      });
    }
  };

  useEffect(() => {
    loadTransitData();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const viewportAnchor = window.innerHeight * 0.35;
      for (let i = LANDING_SECTIONS.length - 1; i >= 0; i -= 1) {
        const el = document.getElementById(LANDING_SECTIONS[i].id);
        if (el && el.getBoundingClientRect().top <= viewportAnchor) {
          setActiveSectionId(LANDING_SECTIONS[i].id);
          break;
        }
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const jumpToSection = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const selectedHighlight =
    SHUTTLE_HOTSPOTS.find((h) => h.id === activeHighlightId) || SHUTTLE_HOTSPOTS[0];

  const selectedRoute = useMemo(
    () => routesState.routes.find((r) => r._id === selectedRouteId) || routesState.routes[0] || null,
    [routesState.routes, selectedRouteId]
  );

  const selectedRouteTrip = useMemo(
    () => activeTrips.find((t) => !selectedRoute || t.route?._id === selectedRoute._id) || null,
    [activeTrips, selectedRoute]
  );

  const selectedRouteShuttle = useMemo(
    () =>
      selectedRouteTrip?.shuttle ||
      shuttles.find((s) => (s.assignedRoute?._id || s.assignedRoute) === selectedRoute?._id) ||
      shuttles[0] ||
      null,
    [selectedRouteTrip, shuttles, selectedRoute]
  );

  const uniqueStopsCount = useMemo(() => {
    const ids = new Set();
    routesState.routes.forEach((route) => {
      getRouteOrderedStops(route).forEach((entry) => {
        if (entry.stop?._id) ids.add(String(entry.stop._id));
      });
    });
    return ids.size;
  }, [routesState.routes]);

  const modeInfo = getTrackingModeInfo(selectedRouteTrip);
  const { hero, featuresSection, showcase, cta } = SITE_CONFIG;

  return (
    <div className="pb-5">
      {/* Compact Sticky Section Navigation Rail */}
      <div className="container pt-3 d-flex justify-content-center">
        <nav
          className="cs-section-rail px-2 py-1 d-sm-inline-flex flex-wrap align-items-center justify-content-center gap-1"
          aria-label="Landing page sections"
        >
          {LANDING_SECTIONS.map((sec, idx) => {
            const active = activeSectionId === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => jumpToSection(sec.id)}
                className={`btn btn-sm rounded-pill px-3 py-1 fw-semibold ${
                  active ? 'cs-btn-primary' : 'btn-link text-decoration-none cs-text-muted'
                }`}
              >
                {idx + 1}. {sec.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* SECTION 1: HERO + REAL SHUTTLE PHOTO */}
      <section id="section-hero" className="container pt-4 pb-5">
        <div className="row align-items-center g-4 g-lg-5">
          <div className="col-lg-5">
            <div
              className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill mb-3 small fw-semibold"
              style={{ backgroundColor: 'var(--cs-info-bg)', color: 'var(--cs-teal)' }}
            >
              <Radio size={14} aria-hidden="true" />
              <span>{hero.badge}</span>
            </div>

            <h1 className="cs-hero-title fw-bold mb-3 cs-heading">
              {hero.titlePrefix}{' '}
              <span style={{ color: 'var(--cs-teal)' }}>{hero.titleHighlight}</span>
            </h1>

            <p className="cs-text-muted mb-4" style={{ fontSize: '1.05rem' }}>
              {hero.subtitle}
            </p>

            <div className="d-flex flex-wrap gap-2 gap-sm-3 mb-4">
              <button
                type="button"
                className="btn cs-btn-primary cs-btn-touch px-4 flex-grow-1 flex-sm-grow-0"
                onClick={() => jumpToSection('section-showcase')}
              >
                <Compass size={18} aria-hidden="true" />
                <span>{hero.primaryButton}</span>
              </button>

              {isAuthenticated ? (
                <Link
                  to={getRoleHomePath(user.role)}
                  className="btn btn-outline-secondary cs-btn-touch px-4 flex-grow-1 flex-sm-grow-0"
                >
                  <span>Open Dashboard</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="btn btn-outline-secondary cs-btn-touch px-4 flex-grow-1 flex-sm-grow-0"
                >
                  <span>{hero.secondaryButton}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              )}
            </div>

            {/* Live Database Summary Pills */}
            <div className="d-flex flex-wrap gap-3 pt-3 border-top small" style={{ borderColor: 'var(--cs-border)' }}>
              <span className="d-inline-flex align-items-center gap-1 fw-semibold">
                <Bus size={15} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                {routesState.loading ? 'Loading corridors...' : `${routesState.routes.length} Configured Corridors`}
              </span>
              <span className="d-inline-flex align-items-center gap-1 fw-semibold">
                <Navigation size={15} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                {activeTrips.length > 0 ? `${activeTrips.length} Active Trip(s)` : 'Scheduled Timetable Ready'}
              </span>
            </div>
          </div>

          {/* Real 4K Shuttle Photo & Quick Telemetry Highlights */}
          <div className="col-lg-7">
            <div className="cs-photo-frame cs-showcase-photo position-relative">
              <img src={hero.imagePath} alt={hero.imageAlt} fetchPriority="high" decoding="async" />
              <div className="position-absolute bottom-0 start-0 m-3 px-3 py-2 rounded-3 d-inline-flex align-items-center gap-2 small fw-semibold text-white cs-showcase-caption">
                <span className="rounded-circle cs-live-dot" aria-hidden="true" />
                <span>Islamabad Expressway • IST Shuttle Fleet</span>
              </div>
            </div>

            <div className="cs-card p-3 mt-3">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <span className="small fw-bold text-uppercase cs-text-muted">
                  Shuttle System Highlights
                </span>
                <div className="cs-pill-row-3 d-sm-flex flex-wrap gap-1 w-100 w-sm-auto" role="group" aria-label="Shuttle system highlights">
                  {SHUTTLE_HOTSPOTS.map((hs) => (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => setActiveHighlightId(hs.id)}
                      className={`btn btn-sm rounded-pill px-2 px-sm-3 ${
                        activeHighlightId === hs.id ? 'cs-btn-primary' : 'btn-outline-secondary'
                      }`}
                      aria-pressed={activeHighlightId === hs.id}
                    >
                      {hs.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="small">
                <strong style={{ color: 'var(--cs-teal)' }}>{selectedHighlight.title}:</strong>{' '}
                <span className="cs-text-muted">{selectedHighlight.detail}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Platform Highlights Strip (Database-backed counts) */}
        <div className="row g-2 g-md-3 mt-4 pt-2">
          {[
            {
              value: routesState.loading ? '—' : routesState.routes.length || 4,
              label: 'Active Corridors',
              sub: 'Faizabad • Saddar • Sihala',
              Icon: Compass,
            },
            {
              value: routesState.loading ? '—' : uniqueStopsCount || 9,
              label: 'Mapped Stops',
              sub: 'Ordered with ETA offsets',
              Icon: MapPin,
            },
            {
              value: 'PKR 150',
              label: 'Standard Seat Fare',
              sub: 'Printable INV-IST invoice',
              Icon: Bus,
            },
            {
              value: '3 Roles',
              label: 'Dedicated Consoles',
              sub: 'Student • Driver • Admin',
              Icon: Users,
            },
          ].map(({ value, label, sub, Icon }) => (
            <div key={label} className="col-6 col-lg-3">
              <div className="cs-card cs-card-interactive p-3 h-100 d-flex align-items-center gap-3">
                <span
                  className="d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0 cs-feature-icon cs-tone-teal"
                  style={{ width: '40px', height: '40px' }}
                >
                  <Icon size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="h5 fw-bold mb-0" style={{ lineHeight: 1.15 }}>{value}</div>
                  <div className="small fw-semibold">{label}</div>
                  <div className="small cs-text-muted d-none d-sm-block" style={{ fontSize: '0.73rem' }}>{sub}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 2: INTERACTIVE FEATURES EXPLANATION */}
      <section id="section-features" className="container py-4 py-md-5">
        <div className="cs-card p-3 p-md-5 overflow-hidden">
          <div className="row align-items-stretch g-4 g-lg-5">
            <div className="col-lg-5 min-w-0 d-flex flex-column">
              <span className="text-uppercase fw-bold small cs-eyebrow">
                {featuresSection.eyebrow}
              </span>
              <h2 className="h3 fw-bold mt-1 mb-2">{featuresSection.heading}</h2>
              <p className="small cs-text-muted mb-3">
                Select a capability to preview live features.
              </p>

              <div className="d-flex flex-column gap-2 flex-grow-1 justify-content-between">
                {featuresSection.items.map(({ key, title, desc, tone }) => {
                  const Icon = FEATURE_ICONS[key] || Navigation;
                  const active = activeFeatureKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveFeatureKey(key)}
                      className={`cs-stop-list-btn d-flex align-items-start gap-3 ${active ? 'selected' : ''}`}
                      aria-pressed={active}
                    >
                      <span
                        className={`d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0 cs-feature-icon cs-tone-${tone}`}
                      >
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <span>
                        <strong className="d-block small mb-1">{title}</strong>
                        <span className="small cs-text-muted">{desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="col-lg-7 min-w-0 d-flex">
              <div
                className="p-3 p-md-4 rounded-3 border overflow-hidden w-100 h-100"
                style={{ backgroundColor: 'var(--cs-surface-subtle)', borderColor: 'var(--cs-border)' }}
              >
                {activeFeatureKey === 'seats' ? (
                  <div className="text-center py-3">
                    <div className="small fw-bold text-uppercase cs-text-muted mb-3">
                      Seat Alert Occupancy Gauge
                    </div>
                    <OccupancyGauge occupancy={selectedRouteShuttle?.occupancy || 'MODERATE'} />
                    <p className="small cs-text-muted mt-3 mb-0">
                      Official driver status is never overwritten by unverified student crowd reports.
                    </p>
                  </div>
                ) : activeFeatureKey === 'map' ? (
                  <div>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                      <div className="small fw-bold text-uppercase cs-text-muted">
                        Corridor Routes &amp; Travel Time
                      </div>
                      <div className="d-flex flex-wrap gap-1">
                        <StatusBadge status="LIVE_GPS" labelOverride="LIVE_GPS" />
                        <StatusBadge status="DEMO_SIMULATION" labelOverride="DEMO SIM" />
                        <StatusBadge status="SCHEDULED" labelOverride="SCHEDULED" />
                      </div>
                    </div>

                    <div className="d-flex flex-column gap-2">
                      {(routesState.routes.length > 0 ? routesState.routes : [selectedRoute].filter(Boolean)).map((r) => {
                        const rStops = getRouteOrderedStops(r);
                        const originStop = rStops[0]?.stop?.name || 'Origin';
                        const destStop = rStops[rStops.length - 1]?.stop?.name || 'IST Campus';
                        const isSelected = selectedRoute?._id === r._id;
                        return (
                          <button
                            key={r._id || r.code}
                            type="button"
                            onClick={() => {
                              if (r._id) setSelectedRouteId(r._id);
                              jumpToSection('section-showcase');
                            }}
                            className={`cs-card cs-card-interactive text-start p-2 p-sm-3 d-flex flex-column flex-sm-row align-items-start align-items-sm-center gap-2 gap-sm-3 overflow-hidden w-100 ${
                              isSelected ? 'border-2' : ''
                            }`}
                            style={isSelected ? { borderColor: 'var(--cs-teal)' } : undefined}
                            title="Click to inspect this route on the live map"
                          >
                            <img
                              src={hero.imagePath}
                              alt={hero.imageAlt}
                              className="rounded-2 flex-shrink-0"
                              style={{ width: '74px', height: '48px', objectFit: 'cover' }}
                              loading="lazy"
                              decoding="async"
                            />
                            <div className="min-w-0 flex-grow-1 w-100" style={{ overflowWrap: 'anywhere' }}>
                              <div className="d-flex flex-wrap align-items-center justify-content-between gap-1 mb-1">
                                <span className="fw-bold small" style={{ lineHeight: 1.3 }}>
                                  {r.code} • {r.name}
                                </span>
                                <span
                                  className="badge rounded-pill flex-shrink-0"
                                  style={{ backgroundColor: 'var(--cs-info-bg)', color: 'var(--cs-teal)' }}
                                >
                                  ~{r.estimatedDurationMinutes || 40} min
                                </span>
                              </div>
                              <div className="small cs-text-muted d-flex flex-wrap align-items-center gap-1" style={{ lineHeight: 1.3 }}>
                                <MapPin size={13} className="flex-shrink-0" style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                                <span className="fw-semibold">{originStop}</span>
                                <ArrowRight size={12} className="flex-shrink-0" aria-hidden="true" />
                                <span className="fw-semibold">{destStop}</span>
                                <span className="opacity-75">• {rStops.length || 0} stops</span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : activeFeatureKey === 'etas' ? (
                  <div>
                    <div className="small fw-bold text-uppercase cs-text-muted mb-3">
                      Stop-by-Stop ETA &amp; Freshness Model
                    </div>
                    <div className="row g-3">
                      <div className="col-sm-6">
                        <div className="cs-card p-3">
                          <div className="small cs-text-muted">Selected Corridor</div>
                          <div className="fw-bold">{selectedRoute?.name || 'Faizabad — Expressway — IST'}</div>
                          <div className="small mt-1" style={{ color: 'var(--cs-teal)' }}>
                            {selectedRoute?.stops?.length || 5} ordered stops
                          </div>
                        </div>
                      </div>
                      <div className="col-sm-6">
                        <div className="cs-card p-3">
                          <div className="small cs-text-muted">Current Status</div>
                          <div className="mt-1">
                            <StatusBadge status={modeInfo.badgeStatus} labelOverride={modeInfo.label} />
                          </div>
                          <div className="small cs-text-muted mt-1">
                            Never shows negative countdowns
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="small fw-bold text-uppercase cs-text-muted mb-3">
                      Shifts, Delay Alerts &amp; Real Campus Corridor
                    </div>
                    <div className="cs-photo-frame mb-3" style={{ height: '190px' }}>
                      <img
                        src="/images/campus-stop.jpg"
                        alt="Students boarding a campus shuttle at a sunlit stop"
                      />
                    </div>
                    <div className="d-flex flex-column gap-2 small">
                      <div className="cs-card p-3 d-flex align-items-center justify-content-between">
                        <span>Morning Shifts (To IST) &amp; Afternoon Shifts (From IST)</span>
                        <StatusBadge status="ACTIVE" labelOverride="Filterable" />
                      </div>
                      <div className="cs-card p-3 d-flex align-items-center justify-content-between">
                        <span>Student Stop Waiting Check-In (auto-expires in 20 min)</span>
                        <StatusBadge status="INFO" labelOverride="1 Active / Student" />
                      </div>
                      <div className="cs-card p-3 d-flex align-items-center justify-content-between">
                        <span>Route-Scoped Traffic &amp; Breakdown Alerts</span>
                        <StatusBadge status="WARNING" labelOverride="Real-Time Socket" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: INTERACTIVE MAP & TELEMETRY SHOWCASE (LIVE BACKEND DATA) */}
      <section id="section-showcase" className="container py-5">
        <div className="mb-3 d-flex flex-wrap align-items-end justify-content-between gap-2">
          <div>
            <span className="text-uppercase fw-bold small cs-eyebrow">
              {showcase.eyebrow}
            </span>
            <h2 className="h3 fw-bold mt-1 mb-1">{showcase.heading}</h2>
            <p className="small cs-text-muted mb-0">{showcase.subtitle}</p>
          </div>
          {selectedRouteShuttle && (
            <div className="d-flex align-items-center gap-2">
              <span className="small cs-text-muted">Shuttle {selectedRouteShuttle.busNumber}:</span>
              <StatusBadge status={selectedRouteShuttle.occupancy || 'EMPTY'} />
            </div>
          )}
        </div>

        <StudentMapSection
          routes={routesState.routes}
          selectedRouteId={selectedRoute?._id || ''}
          onSelectRoute={setSelectedRouteId}
          selectedStopId={selectedStopId}
          onSelectStop={setSelectedStopId}
          activeTrips={activeTrips}
          loading={routesState.loading}
          error={routesState.error}
          onRetry={loadTransitData}
        />
      </section>

      {/* HOW IT WORKS — 3 COMPACT STEPS */}
      <section className="container py-4">
        <div className="text-center mb-3">
          <span className="text-uppercase fw-bold small cs-eyebrow">Quick Commute Flow</span>
          <h2 className="h4 fw-bold mt-1 mb-0">From Stop to Seat in 3 Simple Steps</h2>
        </div>
        <div className="row g-3">
          {[
            {
              step: '01',
              title: 'Pick Corridor & Stop',
              desc: 'Use Nearest Stop GPS or choose your morning/afternoon route and boarding stop.',
            },
            {
              step: '02',
              title: 'Reserve Seat & Invoice',
              desc: 'Select an open seat on the coach grid, pay in demo sandbox, and print your INV-IST invoice.',
            },
            {
              step: '03',
              title: 'Track Live & Board',
              desc: 'Watch live shuttle progress, driver-verified Seat Alerts, and 20-minute stop check-ins.',
            },
          ].map(({ step, title, desc }) => (
            <div key={step} className="col-md-4">
              <div className="cs-card cs-card-interactive p-3 p-md-4 h-100">
                <span
                  className="badge rounded-pill mb-2 fw-bold"
                  style={{ backgroundColor: 'var(--cs-info-bg)', color: 'var(--cs-teal)' }}
                >
                  STEP {step}
                </span>
                <h3 className="h6 fw-bold mb-1">{title}</h3>
                <p className="small cs-text-muted mb-0">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: FINAL CALL TO ACTION */}
      <section id="section-cta" className="container pt-4 pb-3">
        <div className="cs-dash-hero p-4 p-md-5">
          <div className="position-relative z-1 row align-items-center g-4">
            <div className="col-lg-5">
              <div
                className="cs-photo-frame position-relative"
                style={{ height: '220px', borderColor: 'rgba(255,255,255,0.18)' }}
              >
                <img
                  src="/images/campus-stop.jpg"
                  alt="Students boarding CampusShuttle at campus transit stop"
                  loading="lazy"
                  decoding="async"
                />
                <div className="position-absolute bottom-0 start-0 m-2 px-3 py-1 rounded-pill small fw-semibold text-white cs-showcase-caption">
                  IST Campus Transit Stop
                </div>
              </div>
            </div>
            <div className="col-lg-7">
              <span className="badge rounded-pill cs-pill-teal mb-2">{cta.eyebrow}</span>
              <h2 className="h3 fw-bold text-white mb-2">{cta.heading}</h2>
              <p className="small cs-dash-hero-sub mb-4" style={{ maxWidth: '42rem' }}>
                {cta.subtitle}
              </p>
              <div className="d-flex flex-column flex-sm-row flex-wrap gap-2">
                {isAuthenticated ? (
                  <Link
                    to={getRoleHomePath(user.role)}
                    className="btn cs-btn-primary cs-btn-touch px-4 justify-content-center"
                  >
                    <span>Open {user.role} Hub</span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                ) : (
                  <>
                    <Link to="/register" className="btn cs-btn-primary cs-btn-touch px-4 justify-content-center">
                      <span>Student Sign Up</span>
                      <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                    <Link to="/login" className="btn btn-outline-light-soft cs-btn-touch px-4 justify-content-center">
                      <span>Sign In</span>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
