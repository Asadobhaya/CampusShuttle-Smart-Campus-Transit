import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import {
  CheckCircle2,
  Compass,
  ExternalLink,
  List,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Navigation,
  Radio,
} from 'lucide-react';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';
import InterpolatedShuttleMarker from './InterpolatedShuttleMarker';
import {
  formatTimeAgo,
  getBearingDegrees,
  getRouteOrderedStops,
  getRoutePolyline,
  getTrackingModeInfo,
} from '../../utils/transitUtils';

const IST_DEFAULT_CENTER = [33.595, 73.125];

function createStopIcon(sequence, stop, isSelected) {
  const isCampus = Boolean(stop?.isCampusStop);
  const isApprox = stop?.coordinateSource === 'APPROXIMATE_DEMO';
  const fill = isCampus ? '#142B4A' : isApprox ? '#B86E08' : '#087F8C';
  const stroke = isSelected ? '#22D3EE' : '#FFFFFF';
  const size = isSelected ? 36 : 30;
  const dash = isApprox ? 'stroke-dasharray="3,2"' : '';

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 34 34" style="filter:drop-shadow(0 2px 5px rgba(11,27,50,0.35));">
      <circle cx="17" cy="17" r="13.5" fill="${fill}" stroke="${stroke}" stroke-width="${isSelected ? 3 : 2.2}" ${dash} />
      <text x="17" y="21" text-anchor="middle" fill="#FFFFFF" font-size="${isCampus ? '9.5' : '11'}" font-weight="700" font-family="Inter, Arial, sans-serif">
        ${isCampus ? 'IST' : sequence}
      </text>
    </svg>
  `;

  return L.divIcon({
    html: svg,
    className: 'cs-leaflet-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function createDirectionArrowIcon(angle) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 20 20" style="transform: rotate(${angle}deg);">
      <circle cx="10" cy="10" r="8" fill="#142B4A" fill-opacity="0.88" stroke="#FFFFFF" stroke-width="1.2"/>
      <path d="M10 4 L14 13 L10 10.5 L6 13 Z" fill="#22D3EE" />
    </svg>
  `;
  return L.divIcon({
    html: svg,
    className: 'cs-leaflet-marker',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function FitRouteController({ polyline, focusPoint, fitTrigger }) {
  const map = useMap();

  useEffect(() => {
    if (polyline.length >= 2) {
      map.fitBounds(polyline, { padding: [36, 36], maxZoom: 14 });
    } else if (polyline.length === 1) {
      map.setView(polyline[0], 13);
    }
  }, [map, polyline, fitTrigger]);

  useEffect(() => {
    if (focusPoint && typeof focusPoint.lat === 'number' && typeof focusPoint.lng === 'number') {
      map.panTo([focusPoint.lat, focusPoint.lng], { animate: true });
    }
  }, [map, focusPoint]);

  return null;
}

export default function StudentMapSection({
  routes = [],
  selectedRouteId,
  onSelectRoute,
  selectedStopId,
  onSelectStop,
  activeTrips = [],
  loading,
  error,
  onRetry,
  onQuickCheckIn,
}) {
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'list'
  const [fitTrigger, setFitTrigger] = useState(0);

  const selectedRoute = useMemo(
    () => routes.find((r) => r._id === selectedRouteId) || routes[0] || null,
    [routes, selectedRouteId]
  );

  const orderedStops = useMemo(() => getRouteOrderedStops(selectedRoute), [selectedRoute]);
  const polyline = useMemo(() => getRoutePolyline(selectedRoute), [selectedRoute]);

  const directionArrows = useMemo(() => {
    if (polyline.length < 2) return [];
    const arrows = [];
    for (let i = 0; i < polyline.length - 1; i += 1) {
      const [lat1, lng1] = polyline[i];
      const [lat2, lng2] = polyline[i + 1];
      arrows.push({
        id: `${i}-${lat1}-${lng1}`,
        position: [(lat1 + lat2) / 2, (lng1 + lng2) / 2],
        angle: getBearingDegrees(lat1, lng1, lat2, lng2),
      });
    }
    return arrows;
  }, [polyline]);

  const routeTrips = useMemo(
    () =>
      activeTrips.filter(
        (t) =>
          (!selectedRoute || t.route?._id === selectedRoute._id) &&
          typeof t.currentPosition?.lat === 'number' &&
          typeof t.currentPosition?.lng === 'number'
      ),
    [activeTrips, selectedRoute]
  );

  const selectedStopEntry = useMemo(
    () =>
      orderedStops.find((entry) => entry.stop?._id === selectedStopId) || orderedStops[0] || null,
    [orderedStops, selectedStopId]
  );

  const selectedStopEta = useMemo(() => {
    const tripWithEta = routeTrips.find((t) => Array.isArray(t.eta?.stops));
    if (!tripWithEta || !selectedStopEntry) return null;
    return (
      tripWithEta.eta.stops.find(
        (s) => String(s.stopId) === String(selectedStopEntry.stop?._id)
      ) || null
    );
  }, [routeTrips, selectedStopEntry]);

  if (loading) {
    return <LoadingSkeleton lines={8} height="1.5rem" />;
  }

  if (error) {
    return (
      <StateMessage
        variant="error"
        title="Unable to load corridor map"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  if (!selectedRoute) {
    return (
      <StateMessage
        variant="empty"
        title="No routes available"
        message="Ask an administrator to configure or seed sample IST corridor routes."
        onRetry={onRetry}
      />
    );
  }

  return (
    <section className="cs-card p-3 p-md-4" aria-labelledby="route-map-heading">
      {/* Header & Controls */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <div>
          <div className="d-flex align-items-center gap-2">
            <Compass size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="route-map-heading" className="h5 fw-bold mb-0">
              Corridor Map &amp; Ordered Stops
            </h2>
          </div>
          <p className="small cs-text-muted mb-0 mt-1">
            {selectedRoute.disclaimer ||
              'Sample academic corridor route for CampusShuttle demonstration; not an official IST transport route.'}
          </p>
        </div>

        <div className="cs-view-toggle-3 d-sm-flex flex-wrap align-items-center gap-2">
          <button
            type="button"
            className={`btn btn-sm cs-btn-touch px-2 px-sm-3 justify-content-center ${
              viewMode === 'split' ? 'cs-btn-primary' : 'btn-outline-secondary'
            }`}
            onClick={() => setViewMode('split')}
          >
            <MapIcon size={15} className="flex-shrink-0" aria-hidden="true" />
            <span>Map + List</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm cs-btn-touch px-2 px-sm-3 justify-content-center ${
              viewMode === 'list' ? 'cs-btn-primary' : 'btn-outline-secondary'
            }`}
            onClick={() => setViewMode('list')}
          >
            <List size={15} className="flex-shrink-0" aria-hidden="true" />
            <span>Text / List</span>
          </button>
          {viewMode === 'split' && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary cs-btn-touch px-2 px-sm-3 justify-content-center"
              onClick={() => setFitTrigger((c) => c + 1)}
            >
              <Maximize2 size={15} className="flex-shrink-0" aria-hidden="true" />
              <span>Fit Route</span>
            </button>
          )}
        </div>
      </div>

      {/* Route Selection Pills */}
      <div className="mb-3" role="group" aria-label="Select corridor route">
        <div className="cs-tab-strip cs-route-grid-mobile">
          {routes.map((route) => {
            const active = route._id === selectedRoute._id;
            return (
              <button
                key={route._id}
                type="button"
                className={`cs-tab-btn ${active ? 'active' : ''}`}
                onClick={() => onSelectRoute(route._id)}
                aria-pressed={active}
              >
                <span>{route.code}</span>
                <span className="fw-normal opacity-75">
                  ({route.direction === 'FROM_IST' ? 'From IST' : 'To IST'})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="row g-3">
        {/* Interactive Leaflet Map Centerpiece */}
        {viewMode === 'split' && (
          <div className="col-xl-8">
            <div className="cs-map-wrapper" role="region" aria-label="Interactive OpenStreetMap corridor map">
              {/* Floating Top Map Telemetry Bar */}
              <div className="cs-map-overlay-top">
                <div className="cs-map-overlay-pill px-3 py-1 d-inline-flex align-items-center gap-2 small">
                  <span
                    className="rounded-circle d-inline-block"
                    style={{
                      width: 8,
                      height: 8,
                      backgroundColor:
                        routeTrips.length > 0
                          ? routeTrips[0].isDemoSimulation
                            ? '#F59E0B'
                            : '#10B981'
                          : '#94A3B8',
                    }}
                    aria-hidden="true"
                  />
                  <span className="fw-bold">{selectedRoute.code}</span>
                  <span className="opacity-75 d-none d-sm-inline">
                    • {routeTrips.length > 0 ? getTrackingModeInfo(routeTrips[0]).label : 'Scheduled Route'}
                  </span>
                  {routeTrips[0]?.lastLocationUpdate && (
                    <span className="opacity-75 d-none d-md-inline">
                      ({formatTimeAgo(routeTrips[0].lastLocationUpdate)})
                    </span>
                  )}
                </div>

                {routeTrips[0]?.eta?.nextStop?.stopId && (
                  <button
                    type="button"
                    className="btn btn-sm cs-map-overlay-pill px-3 py-1"
                    onClick={() => onSelectStop(routeTrips[0].eta.nextStop.stopId)}
                  >
                    <Navigation size={13} className="me-1" aria-hidden="true" />
                    <span>Next: {routeTrips[0].eta.nextStop.stopName}</span>
                  </button>
                )}
              </div>

              {/* Floating Bottom-Left Legend (preserves OSM bottom-right attribution) */}
              <div className="cs-map-legend-float px-2 py-1 d-flex flex-wrap align-items-center gap-2" style={{ fontSize: '0.72rem' }}>
                <span className="d-inline-flex align-items-center gap-1">
                  <span className="rounded-circle d-inline-block" style={{ width: 8, height: 8, backgroundColor: '#0B1B32', border: '1px solid #2DD4BF' }} />
                  IST
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <span className="rounded-circle d-inline-block" style={{ width: 8, height: 8, backgroundColor: '#0D9488' }} />
                  OSM Stop
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <span className="rounded-circle d-inline-block" style={{ width: 8, height: 8, backgroundColor: '#B45309' }} />
                  Demo Stop
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <span className="rounded-circle d-inline-block" style={{ width: 8, height: 8, backgroundColor: '#10B981' }} />
                  Live GPS
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <span className="rounded-circle d-inline-block" style={{ width: 8, height: 8, backgroundColor: '#F59E0B' }} />
                  Sim
                </span>
              </div>

              <MapContainer
                center={polyline[0] || IST_DEFAULT_CENTER}
                zoom={12}
                scrollWheelZoom={false}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <FitRouteController
                  polyline={polyline}
                  focusPoint={selectedStopEntry?.stop}
                  fitTrigger={fitTrigger}
                />

                {polyline.length >= 2 && (
                  <>
                    <Polyline
                      positions={polyline}
                      pathOptions={{
                        color: '#142B4A',
                        weight: 7,
                        opacity: 0.42,
                      }}
                    />
                    <Polyline
                      positions={polyline}
                      pathOptions={{
                        color: '#087F8C',
                        weight: 4.5,
                        opacity: 0.94,
                        className: 'cs-route-polyline-animated',
                      }}
                    />
                  </>
                )}

                {directionArrows.map((arrow) => (
                  <Marker
                    key={arrow.id}
                    position={arrow.position}
                    icon={createDirectionArrowIcon(arrow.angle)}
                    interactive={false}
                  />
                ))}

                {orderedStops.map((entry) => {
                  const stop = entry.stop;
                  if (typeof stop?.lat !== 'number' || typeof stop?.lng !== 'number') return null;
                  const isSelected = selectedStopEntry?.stop?._id === stop._id;
                  return (
                    <Marker
                      key={stop._id}
                      position={[stop.lat, stop.lng]}
                      icon={createStopIcon(entry.sequence, stop, isSelected)}
                      eventHandlers={{
                        click: () => onSelectStop(stop._id),
                      }}
                    >
                      <Popup>
                        <div className="small" style={{ minWidth: '190px' }}>
                          <div className="fw-bold mb-1">
                            {entry.sequence}. {stop.name}
                          </div>
                          <div className="mb-1 text-secondary">
                            Sector: {stop.sector} • Offset: +{entry.offsetMinutes} min
                          </div>
                          <div className="mb-2">
                            <span className="badge text-bg-light border">
                              {stop.coordinateSource === 'OSM_NOMINATIM'
                                ? 'OSM Nominatim Verified'
                                : 'Approximate Demo Coordinate'}
                            </span>
                          </div>
                          {onQuickCheckIn && (
                            <button
                              type="button"
                              className="btn btn-sm cs-btn-primary w-100"
                              onClick={() => onQuickCheckIn(selectedRoute._id, stop._id)}
                            >
                              Check In Here
                            </button>
                          )}
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}

                {routeTrips.map((trip) => (
                  <InterpolatedShuttleMarker key={trip._id} trip={trip} />
                ))}
              </MapContainer>
            </div>

            {/* Map Legend */}
            <div
              className="mt-2 p-2 px-3 rounded d-flex flex-wrap align-items-center gap-3 small cs-text-muted"
              style={{ backgroundColor: 'var(--cs-surface-subtle)' }}
            >
              <span className="d-inline-flex align-items-center gap-1">
                <span
                  className="rounded-circle d-inline-block"
                  style={{ width: 10, height: 10, backgroundColor: '#142B4A' }}
                />
                IST Campus
              </span>
              <span className="d-inline-flex align-items-center gap-1">
                <span
                  className="rounded-circle d-inline-block"
                  style={{ width: 10, height: 10, backgroundColor: '#087F8C' }}
                />
                OSM Verified Stop
              </span>
              <span className="d-inline-flex align-items-center gap-1">
                <span
                  className="rounded-circle d-inline-block"
                  style={{ width: 10, height: 10, backgroundColor: '#B86E08' }}
                />
                Approx. Demo Stop
              </span>
              <span className="d-inline-flex align-items-center gap-1">
                <Navigation size={13} style={{ color: '#217A55' }} aria-hidden="true" />
                Live GPS Shuttle
              </span>
              <span className="d-inline-flex align-items-center gap-1">
                <Radio size={13} style={{ color: '#B86E08' }} aria-hidden="true" />
                Demo Simulation Shuttle
              </span>
            </div>
          </div>
        )}

        {/* Accessible Stop List & Selected Stop Panel */}
        <div className={viewMode === 'split' ? 'col-xl-4' : 'col-12'}>
          <div className="d-flex flex-column gap-3 h-100">
            <div>
              <h3 className="h6 fw-bold mb-2">
                Ordered Route Stops ({orderedStops.length})
              </h3>
              <div
                className="d-flex flex-column gap-2"
                style={{ maxHeight: viewMode === 'split' ? '265px' : 'none', overflowY: 'auto' }}
              >
                {orderedStops.map((entry) => {
                  const stop = entry.stop;
                  const isSelected = selectedStopEntry?.stop?._id === stop._id;
                  const isApprox = stop.coordinateSource !== 'OSM_NOMINATIM';
                  return (
                    <button
                      key={stop._id}
                      type="button"
                      className={`cs-stop-list-btn ${isSelected ? 'selected' : ''}`}
                      onClick={() => onSelectStop(stop._id)}
                      aria-pressed={isSelected}
                    >
                      <div className="d-flex align-items-start justify-content-between gap-2">
                        <div>
                          <div className="fw-semibold small">
                            {entry.sequence}. {stop.name}
                          </div>
                          <div className="cs-text-muted" style={{ fontSize: '0.78rem' }}>
                            {stop.sector} • +{entry.offsetMinutes} min from origin
                          </div>
                        </div>
                        <span
                          className={`badge ${
                            isApprox ? 'text-bg-warning' : 'text-bg-light border'
                          }`}
                          style={{ fontSize: '0.7rem' }}
                        >
                          {isApprox ? 'Approx. Demo' : 'OSM Verified'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Stop Detail Panel */}
            {selectedStopEntry?.stop && (
              <div
                className="p-3 rounded border mt-auto"
                style={{
                  backgroundColor: 'var(--cs-surface-subtle)',
                  borderColor: 'var(--cs-border)',
                }}
                aria-live="polite"
              >
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                  <div className="fw-bold d-flex align-items-center gap-2">
                    <MapPin size={16} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                    <span>{selectedStopEntry.stop.name}</span>
                  </div>
                  <StatusBadge
                    status={
                      selectedStopEntry.stop.coordinateSource === 'OSM_NOMINATIM'
                        ? 'ACTIVE'
                        : 'WARNING'
                    }
                    labelOverride={
                      selectedStopEntry.stop.coordinateSource === 'OSM_NOMINATIM'
                        ? 'OSM Nominatim'
                        : 'Approx. Demo Coord.'
                    }
                  />
                </div>

                <p className="small cs-text-muted mb-2">
                  {selectedStopEntry.stop.description || 'Corridor stop along selected route.'}
                </p>

                <div className="small mb-2 d-flex flex-wrap gap-3">
                  <span>
                    <strong>Coords:</strong> {selectedStopEntry.stop.lat?.toFixed(5)},{' '}
                    {selectedStopEntry.stop.lng?.toFixed(5)}
                  </span>
                  {selectedStopEta && typeof selectedStopEta.etaMinutes === 'number' && (
                    <span style={{ color: 'var(--cs-teal)' }}>
                      <strong>Live Est.:</strong>{' '}
                      {selectedStopEta.status === 'PASSED'
                        ? 'Shuttle already passed'
                        : selectedStopEta.etaMinutes === 0
                        ? 'Arriving now'
                        : `~${selectedStopEta.etaMinutes} min`}
                    </span>
                  )}
                </div>

                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  {selectedStopEntry.stop.coordinateSourceUrl?.startsWith('http') ? (
                    <a
                      href={selectedStopEntry.stop.coordinateSourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="small text-decoration-none d-inline-flex align-items-center gap-1"
                    >
                      <span>View OSM Source</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="small cs-text-muted">
                      {selectedStopEntry.stop.coordinateSourceUrl || 'Approximate demo coordinate'}
                    </span>
                  )}

                  {onQuickCheckIn && (
                    <button
                      type="button"
                      className="btn btn-sm cs-btn-primary cs-btn-touch px-3"
                      onClick={() =>
                        onQuickCheckIn(selectedRoute._id, selectedStopEntry.stop._id)
                      }
                    >
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>Check In at Stop</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
