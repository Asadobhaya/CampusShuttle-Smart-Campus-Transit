import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Marker, Popup } from 'react-leaflet';
import { formatTimeAgo, getTrackingModeInfo } from '../../utils/transitUtils';

function createShuttleIcon(trip) {
  const isDemo = Boolean(trip?.isDemoSimulation || trip?.trackingMode === 'DEMO_SIMULATION');
  const fill = isDemo ? '#B86E08' : '#087F8C';
  const ringColor = isDemo ? 'rgba(184, 110, 8, 0.38)' : 'rgba(34, 211, 238, 0.42)';
  const heading = Number(trip?.currentPosition?.heading) || 0;
  const tag = isDemo ? 'SIM' : 'LIVE';
  const busLabel = trip?.shuttle?.busNumber || 'SHUTTLE';

  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 4px 10px rgba(20,43,74,0.35));">
      <div style="position:relative;width:40px;height:40px;display:flex;align-items:center;justify-content:center;">
        <div class="cs-shuttle-pulse" style="position:absolute;inset:0;border-radius:999px;background:${ringColor};"></div>
        <svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 36 36" style="position:relative;transform: rotate(${heading}deg);">
          <circle cx="18" cy="18" r="15" fill="#142B4A" stroke="#FFFFFF" stroke-width="2.4" />
          <circle cx="18" cy="18" r="12" fill="${fill}" />
          <path d="M18 8 L23.5 22 L18 18.8 L12.5 22 Z" fill="#FFFFFF" />
        </svg>
      </div>
      <span style="margin-top:-3px;padding:1px 6px;border-radius:999px;font-size:9px;font-weight:700;letter-spacing:0.3px;background:#142B4A;color:#FFFFFF;border:1.5px solid ${fill};white-space:nowrap;">
        ${tag} • ${busLabel}
      </span>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'cs-leaflet-marker',
    iconSize: [96, 56],
    iconAnchor: [48, 22],
    popupAnchor: [0, -22],
  });
}

export default function InterpolatedShuttleMarker({ trip }) {
  const targetLat = trip?.currentPosition?.lat;
  const targetLng = trip?.currentPosition?.lng;

  const [displayPos, setDisplayPos] = useState([targetLat, targetLng]);
  const currentPosRef = useRef([targetLat, targetLng]);
  const rafRef = useRef(null);

  useEffect(() => {
    if (typeof targetLat !== 'number' || typeof targetLng !== 'number') return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const [startLat, startLng] = currentPosRef.current;
    if (
      prefersReducedMotion ||
      typeof startLat !== 'number' ||
      typeof startLng !== 'number' ||
      (Math.abs(targetLat - startLat) < 0.000001 && Math.abs(targetLng - startLng) < 0.000001)
    ) {
      currentPosRef.current = [targetLat, targetLng];
      setDisplayPos([targetLat, targetLng]);
      return undefined;
    }

    const durationMs = 950;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const lat = startLat + (targetLat - startLat) * eased;
      const lng = startLng + (targetLng - startLng) * eased;
      currentPosRef.current = [lat, lng];
      setDisplayPos([lat, lng]);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [targetLat, targetLng]);

  const icon = useMemo(() => createShuttleIcon(trip), [trip]);
  const mode = getTrackingModeInfo(trip);

  if (typeof displayPos[0] !== 'number' || typeof displayPos[1] !== 'number') {
    return null;
  }

  return (
    <Marker position={displayPos} icon={icon}>
      <Popup>
        <div className="small" style={{ minWidth: '200px' }}>
          <div className="fw-bold mb-1">
            {trip.shuttle?.busNumber} ({mode.label})
          </div>
          <div>Progress: {trip.progressPercent || 0}%</div>
          <div>Updated: {formatTimeAgo(trip.lastLocationUpdate)}</div>
          <div>Occupancy: {trip.shuttle?.occupancy || 'EMPTY'}</div>
        </div>
      </Popup>
    </Marker>
  );
}
