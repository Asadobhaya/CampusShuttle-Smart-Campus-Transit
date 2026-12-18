const STALE_THRESHOLD_MS = 2 * 60 * 1000; // 2 minutes

/**
 * Haversine distance in kilometers between two [lat, lng] coordinates.
 */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Computes nearest stop index and approximate progress percentage along ordered route stops.
 */
export function computeRouteProgress(route, lat, lng) {
  const orderedStops = [...(route?.stops || [])].sort((a, b) => a.sequence - b.sequence);
  if (orderedStops.length === 0 || typeof lat !== 'number' || typeof lng !== 'number') {
    return { currentStopIndex: 0, progressPercent: 0 };
  }

  let bestIdx = 0;
  let bestDist = Infinity;

  orderedStops.forEach((entry, idx) => {
    const stopDoc = entry.stop;
    if (stopDoc && typeof stopDoc.lat === 'number' && typeof stopDoc.lng === 'number') {
      const dist = haversineKm(lat, lng, stopDoc.lat, stopDoc.lng);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    }
  });

  const maxIdx = Math.max(orderedStops.length - 1, 1);
  const progressPercent = Math.min(100, Math.max(0, Math.round((bestIdx / maxIdx) * 100)));
  return { currentStopIndex: bestIdx, progressPercent };
}

/**
 * Builds honest stop-by-stop ETA estimates for an active trip.
 * Never returns negative countdowns and marks stale/unavailable states explicitly.
 */
export function buildTripEtas(trip, route) {
  if (!route || !Array.isArray(route.stops) || route.stops.length === 0) {
    return {
      available: false,
      reason: 'No ordered stops configured for this route.',
      isStale: true,
      stops: [],
      nextStop: null,
    };
  }

  const orderedStops = [...route.stops].sort((a, b) => a.sequence - b.sequence);
  const totalMinutes = Math.max(1, Number(route.estimatedDurationMinutes) || 40);
  const now = Date.now();
  const lastUpdateMs = trip?.lastLocationUpdate ? new Date(trip.lastLocationUpdate).getTime() : null;
  const hasLocation =
    trip?.currentPosition &&
    typeof trip.currentPosition.lat === 'number' &&
    typeof trip.currentPosition.lng === 'number' &&
    lastUpdateMs !== null;

  const isStale = !lastUpdateMs || now - lastUpdateMs > STALE_THRESHOLD_MS;
  const progress = Math.min(100, Math.max(0, Number(trip?.progressPercent) || 0));
  const elapsedEstimated = (progress / 100) * totalMinutes;

  const stopEtas = orderedStops.map((entry, idx) => {
    const stopOffset = Number(entry.offsetMinutes) ?? Math.round((idx / Math.max(orderedStops.length - 1, 1)) * totalMinutes);
    const remaining = Math.max(0, Math.round(stopOffset - elapsedEstimated));
    const passed = idx < (trip?.currentStopIndex || 0) || (stopOffset < elapsedEstimated && remaining === 0);

    return {
      stopId: entry.stop?._id || entry.stop,
      stopName: entry.stop?.name || `Stop ${entry.sequence}`,
      sequence: entry.sequence,
      offsetMinutes: stopOffset,
      etaMinutes: hasLocation ? remaining : null,
      status: !hasLocation ? 'UNAVAILABLE' : passed ? 'PASSED' : remaining === 0 ? 'ARRIVING' : 'UPCOMING',
    };
  });

  const nextStop = stopEtas.find((s) => s.status === 'ARRIVING' || s.status === 'UPCOMING') || stopEtas[stopEtas.length - 1];

  return {
    available: hasLocation,
    reason: hasLocation ? null : 'Waiting for initial GPS or simulation location update.',
    isStale,
    source: trip?.trackingMode || 'NONE',
    isDemoSimulation: Boolean(trip?.isDemoSimulation),
    lastLocationUpdate: trip?.lastLocationUpdate || null,
    nextStop,
    stops: stopEtas,
  };
}
