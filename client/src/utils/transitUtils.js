import { format, formatDistanceToNow, isValid } from 'date-fns';

export function formatTimeAgo(dateValue) {
  if (!dateValue) return 'Not available';
  const parsed = new Date(dateValue);
  if (!isValid(parsed)) return 'Not available';
  return formatDistanceToNow(parsed, { addSuffix: true });
}

export function formatDateTime(dateValue) {
  if (!dateValue) return 'Not available';
  const parsed = new Date(dateValue);
  if (!isValid(parsed)) return 'Not available';
  return format(parsed, 'dd MMM yyyy, HH:mm');
}

export function formatShortTime(dateValue) {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (!isValid(parsed)) return '—';
  return format(parsed, 'HH:mm:ss');
}

/**
 * Returns remaining seconds until expiry, clamped at 0 so countdowns never go negative.
 */
export function getRemainingSeconds(expiresAt, nowMs = Date.now()) {
  if (!expiresAt) return 0;
  const targetMs = new Date(expiresAt).getTime();
  if (Number.isNaN(targetMs)) return 0;
  return Math.max(0, Math.floor((targetMs - nowMs) / 1000));
}

export function formatCountdown(totalSeconds) {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  if (safe === 0) return 'Expired';
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function getRouteOrderedStops(route) {
  if (!route || !Array.isArray(route.stops)) return [];
  return [...route.stops]
    .filter((entry) => entry && entry.stop)
    .sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
}

export function getRoutePolyline(route) {
  if (Array.isArray(route?.geometry) && route.geometry.length >= 2) {
    return route.geometry.filter(
      (pt) => Array.isArray(pt) && pt.length >= 2 && typeof pt[0] === 'number' && typeof pt[1] === 'number'
    );
  }
  return getRouteOrderedStops(route)
    .map((entry) => entry.stop)
    .filter((stop) => typeof stop.lat === 'number' && typeof stop.lng === 'number')
    .map((stop) => [stop.lat, stop.lng]);
}

export function getTrackingModeInfo(trip) {
  if (!trip) {
    return { badgeStatus: 'SCHEDULED', label: 'Scheduled Estimate', isDemo: false, isLive: false };
  }
  if (trip.isDemoSimulation || trip.trackingMode === 'DEMO_SIMULATION') {
    return { badgeStatus: 'DEMO_SIMULATION', label: 'DEMO SIMULATION', isDemo: true, isLive: false };
  }
  if (trip.trackingMode === 'LIVE_GPS') {
    return { badgeStatus: 'LIVE_GPS', label: 'Live GPS', isDemo: false, isLive: true };
  }
  return { badgeStatus: 'SCHEDULED', label: 'Trip Active (No GPS)', isDemo: false, isLive: false };
}

export function getOccupancySourceLabel(source) {
  switch (source) {
    case 'DRIVER_OFFICIAL':
      return 'Driver Confirmed';
    case 'ADMIN_OFFICIAL':
      return 'Admin Confirmed';
    case 'SYSTEM_DEFAULT':
    default:
      return 'Default Status (Not Driver Updated)';
  }
}

export function getNextScheduledDeparture(schedules = [], routeId = null) {
  const candidates = schedules.filter((s) => !routeId || s.route?._id === routeId || s.route === routeId);
  if (candidates.length === 0) return null;

  const now = new Date();
  const currentHHmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const sorted = [...candidates].sort((a, b) => a.departureTime.localeCompare(b.departureTime));
  const upcomingToday = sorted.find((s) => s.departureTime >= currentHHmm);
  return {
    schedule: upcomingToday || sorted[0],
    isTomorrow: !upcomingToday,
  };
}

export function getBearingDegrees(lat1, lng1, lat2, lng2) {
  if ([lat1, lng1, lat2, lng2].some((n) => typeof n !== 'number')) return 0;
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const dLng = toRad(lng2 - lng1);
  const y = Math.sin(dLng) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function getDistanceKm(lat1, lng1, lat2, lng2) {
  if ([lat1, lng1, lat2, lng2].some((n) => typeof n !== 'number')) return Infinity;
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
