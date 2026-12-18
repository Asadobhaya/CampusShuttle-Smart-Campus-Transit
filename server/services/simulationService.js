import { Trip } from '../models/Trip.js';
import { Shuttle } from '../models/Shuttle.js';
import { Route } from '../models/Route.js';
import { buildTripEtas, computeRouteProgress } from './etaService.js';
import { emitSafe } from '../sockets/socketServer.js';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

const BASE_TICK_INTERVAL_MS = 1800;
const SUBSTEPS_PER_SEGMENT = 8;

// Active simulation runners keyed by tripId
const activeSimulations = new Map();

function computeBearing(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const dLng = toRad(lng2 - lng1);
  const y = Math.sin(dLng) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
  return Math.round((toDeg(Math.atan2(y, x)) + 360) % 360);
}

/**
 * Expands route polyline/stops into smooth interpolated waypoints for controlled simulation.
 */
export function buildSimulationWaypoints(route) {
  const orderedStops = [...(route?.stops || [])].sort((a, b) => a.sequence - b.sequence);
  const rawPoints =
    Array.isArray(route?.geometry) && route.geometry.length >= 2
      ? route.geometry.filter((pt) => Array.isArray(pt) && pt.length >= 2)
      : orderedStops
          .map((entry) => entry.stop)
          .filter((s) => s && typeof s.lat === 'number' && typeof s.lng === 'number')
          .map((s) => [s.lat, s.lng]);

  if (rawPoints.length === 0) return [];
  if (rawPoints.length === 1) {
    return [{ lat: rawPoints[0][0], lng: rawPoints[0][1], heading: 0 }];
  }

  const waypoints = [];
  for (let i = 0; i < rawPoints.length - 1; i += 1) {
    const [lat1, lng1] = rawPoints[i];
    const [lat2, lng2] = rawPoints[i + 1];
    const heading = computeBearing(lat1, lng1, lat2, lng2);

    for (let step = 0; step < SUBSTEPS_PER_SEGMENT; step += 1) {
      const t = step / SUBSTEPS_PER_SEGMENT;
      waypoints.push({
        lat: Number((lat1 + (lat2 - lat1) * t).toFixed(6)),
        lng: Number((lng1 + (lng2 - lng1) * t).toFixed(6)),
        heading,
      });
    }
  }
  const last = rawPoints[rawPoints.length - 1];
  const prev = rawPoints[rawPoints.length - 2];
  waypoints.push({
    lat: Number(last[0].toFixed(6)),
    lng: Number(last[1].toFixed(6)),
    heading: computeBearing(prev[0], prev[1], last[0], last[1]),
  });

  return waypoints;
}

function serializeSimState(sim) {
  return {
    tripId: sim.tripId,
    shuttleId: sim.shuttleId,
    busNumber: sim.busNumber,
    routeId: sim.routeId,
    routeCode: sim.routeCode,
    status: sim.paused ? 'PAUSED' : 'RUNNING',
    speedMultiplier: sim.speedMultiplier,
    stepIndex: sim.stepIndex,
    totalSteps: sim.waypoints.length,
    progressPercent: sim.progressPercent,
    lastTickAt: sim.lastTickAt,
    isDemoSimulation: true,
  };
}

export function getSimulationStatuses() {
  return Array.from(activeSimulations.values()).map(serializeSimState);
}

function broadcastSimStatuses() {
  emitSafe(['role:ADMIN', 'fleet:public'], 'simulation:state', {
    simulations: getSimulationStatuses(),
  });
}

async function persistAndEmitStep(sim) {
  if (sim.paused || sim.tickInFlight) return;
  sim.tickInFlight = true;

  try {
    const trip = await Trip.findById(sim.tripId)
      .populate('shuttle', 'busNumber plateNumber occupancy occupancySource occupancyUpdatedAt serviceState capacity')
      .populate({ path: 'route', populate: { path: 'stops.stop' } })
      .populate('driver', 'name phone phoneApproved');

    if (!trip || trip.status === 'ENDED') {
      stopSimulationForTrip(sim.tripId);
      broadcastSimStatuses();
      return;
    }

    const pt = sim.waypoints[sim.stepIndex];
    const now = new Date();
    const maxStep = Math.max(sim.waypoints.length - 1, 1);
    const progressPercent = Math.min(100, Math.max(0, Math.round((sim.stepIndex / maxStep) * 100)));
    const stopProgress = computeRouteProgress(trip.route, pt.lat, pt.lng);

    trip.status = 'ACTIVE';
    trip.trackingMode = 'DEMO_SIMULATION';
    trip.isDemoSimulation = true;
    trip.currentPosition = {
      lat: pt.lat,
      lng: pt.lng,
      heading: pt.heading,
      speedKmh: Math.round(32 * sim.speedMultiplier),
      updatedAt: now,
      source: 'DEMO_SIMULATION',
    };
    trip.currentStopIndex = stopProgress.currentStopIndex;
    trip.progressPercent = progressPercent;
    trip.lastLocationUpdate = now;

    await trip.save();

    sim.progressPercent = progressPercent;
    sim.lastTickAt = now.toISOString();

    const eta = buildTripEtas(trip, trip.route);
    const tripObj = trip.toJSON();
    if (tripObj.driver && !tripObj.driver.phoneApproved) {
      tripObj.driver.phone = null;
    }
    tripObj.eta = eta;

    emitSafe([`route:${sim.routeId}`, 'fleet:public', 'role:ADMIN'], 'trip:location:updated', {
      trip: tripObj,
      eta,
    });

    // Advance step, looping back smoothly only after reaching terminal stop
    sim.stepIndex = sim.stepIndex + 1 >= sim.waypoints.length ? 0 : sim.stepIndex + 1;
    broadcastSimStatuses();
  } catch (err) {
    logger.warn('Simulation tick error', { tripId: sim.tripId, message: err.message });
  } finally {
    sim.tickInFlight = false;
  }
}

function attachInterval(sim) {
  if (sim.timer) clearInterval(sim.timer);
  const intervalMs = Math.max(450, Math.round(BASE_TICK_INTERVAL_MS / sim.speedMultiplier));
  sim.timer = setInterval(() => {
    persistAndEmitStep(sim);
  }, intervalMs);
}

export async function startSimulation({ shuttleId, routeId, adminUserId, speedMultiplier = 1 }) {
  const shuttle = await Shuttle.findById(shuttleId);
  if (!shuttle) throw new AppError('Shuttle not found.', 404);

  const route = await Route.findById(routeId).populate('stops.stop');
  if (!route) throw new AppError('Route not found.', 404);

  const waypoints = buildSimulationWaypoints(route);
  if (waypoints.length === 0) {
    throw new AppError('Route has no stops or coordinates to simulate.', 400);
  }

  // Prevent duplicate simulator process for the same shuttle
  const duplicateShuttleSim = Array.from(activeSimulations.values()).find(
    (s) => s.shuttleId === shuttle._id.toString()
  );
  if (duplicateShuttleSim) {
    throw new AppError(
      `A simulation is already running for shuttle ${shuttle.busNumber}.`,
      409
    );
  }

  const existingTrip = await Trip.findOne({
    shuttle: shuttle._id,
    status: { $in: ['ACTIVE', 'PAUSED'] },
  });

  if (existingTrip && !existingTrip.isDemoSimulation) {
    throw new AppError(
      `Shuttle ${shuttle.busNumber} already has an active non-simulation trip.`,
      409
    );
  }

  const safeSpeed = Math.min(8, Math.max(0.5, Number(speedMultiplier) || 1));
  const initialPt = waypoints[0];
  const now = new Date();

  let trip = existingTrip;
  if (!trip) {
    trip = await Trip.create({
      shuttle: shuttle._id,
      route: route._id,
      driver: shuttle.assignedDriver || adminUserId,
      status: 'ACTIVE',
      trackingMode: 'DEMO_SIMULATION',
      isDemoSimulation: true,
      startedAt: now,
      currentPosition: {
        lat: initialPt.lat,
        lng: initialPt.lng,
        heading: initialPt.heading,
        speedKmh: Math.round(32 * safeSpeed),
        updatedAt: now,
        source: 'DEMO_SIMULATION',
      },
      currentStopIndex: 0,
      progressPercent: 0,
      lastLocationUpdate: now,
    });
  } else {
    trip.status = 'ACTIVE';
    trip.route = route._id;
    trip.trackingMode = 'DEMO_SIMULATION';
    trip.isDemoSimulation = true;
    await trip.save();
  }

  shuttle.serviceState = 'ACTIVE';
  await shuttle.save();

  const sim = {
    tripId: trip._id.toString(),
    shuttleId: shuttle._id.toString(),
    busNumber: shuttle.busNumber,
    routeId: route._id.toString(),
    routeCode: route.code,
    waypoints,
    stepIndex: 0,
    progressPercent: 0,
    speedMultiplier: safeSpeed,
    paused: false,
    tickInFlight: false,
    lastTickAt: now.toISOString(),
    timer: null,
  };

  activeSimulations.set(sim.tripId, sim);
  attachInterval(sim);

  const populated = await Trip.findById(trip._id)
    .populate('shuttle', 'busNumber plateNumber occupancy occupancySource occupancyUpdatedAt serviceState capacity')
    .populate({ path: 'route', populate: { path: 'stops.stop' } })
    .populate('driver', 'name phone phoneApproved');

  const tripObj = populated.toJSON();
  if (tripObj.driver && !tripObj.driver.phoneApproved) tripObj.driver.phone = null;
  tripObj.eta = buildTripEtas(populated, populated.route);

  emitSafe([`route:${sim.routeId}`, 'fleet:public', 'role:ADMIN'], 'trip:started', {
    trip: tripObj,
  });
  broadcastSimStatuses();

  return {
    simulation: serializeSimState(sim),
    trip: tripObj,
  };
}

export async function pauseSimulation(tripId) {
  const sim = activeSimulations.get(String(tripId));
  if (!sim) throw new AppError('No active simulation found for this trip.', 404);

  sim.paused = true;
  if (sim.timer) {
    clearInterval(sim.timer);
    sim.timer = null;
  }

  await Trip.findByIdAndUpdate(sim.tripId, { status: 'PAUSED' });
  broadcastSimStatuses();
  return serializeSimState(sim);
}

export async function resumeSimulation(tripId) {
  const sim = activeSimulations.get(String(tripId));
  if (!sim) throw new AppError('No simulation found for this trip.', 404);

  sim.paused = false;
  await Trip.findByIdAndUpdate(sim.tripId, { status: 'ACTIVE' });
  attachInterval(sim);
  broadcastSimStatuses();
  return serializeSimState(sim);
}

export async function resetSimulation(tripId) {
  const sim = activeSimulations.get(String(tripId));
  if (!sim) throw new AppError('No simulation found for this trip.', 404);

  sim.stepIndex = 0;
  sim.progressPercent = 0;
  const pt = sim.waypoints[0];
  const now = new Date();

  const trip = await Trip.findById(sim.tripId)
    .populate('shuttle', 'busNumber plateNumber occupancy occupancySource occupancyUpdatedAt serviceState capacity')
    .populate({ path: 'route', populate: { path: 'stops.stop' } })
    .populate('driver', 'name phone phoneApproved');

  if (trip) {
    trip.currentPosition = {
      lat: pt.lat,
      lng: pt.lng,
      heading: pt.heading,
      speedKmh: 0,
      updatedAt: now,
      source: 'DEMO_SIMULATION',
    };
    trip.currentStopIndex = 0;
    trip.progressPercent = 0;
    trip.lastLocationUpdate = now;
    await trip.save();

    const eta = buildTripEtas(trip, trip.route);
    const tripObj = trip.toJSON();
    if (tripObj.driver && !tripObj.driver.phoneApproved) tripObj.driver.phone = null;
    tripObj.eta = eta;

    emitSafe([`route:${sim.routeId}`, 'fleet:public', 'role:ADMIN'], 'trip:location:updated', {
      trip: tripObj,
      eta,
    });
  }

  sim.lastTickAt = now.toISOString();
  broadcastSimStatuses();
  return serializeSimState(sim);
}

export async function setSimulationSpeed(tripId, speedMultiplier) {
  const sim = activeSimulations.get(String(tripId));
  if (!sim) throw new AppError('No simulation found for this trip.', 404);

  sim.speedMultiplier = Math.min(8, Math.max(0.5, Number(speedMultiplier) || 1));
  if (!sim.paused) {
    attachInterval(sim);
  }
  broadcastSimStatuses();
  return serializeSimState(sim);
}

export function stopSimulationForTrip(tripId) {
  const sim = activeSimulations.get(String(tripId));
  if (!sim) return false;
  if (sim.timer) clearInterval(sim.timer);
  activeSimulations.delete(String(tripId));
  return true;
}

export async function stopSimulation(tripId) {
  const id = String(tripId);
  const sim = activeSimulations.get(id);
  stopSimulationForTrip(id);

  const trip = await Trip.findById(id);
  if (trip && trip.status !== 'ENDED') {
    trip.status = 'ENDED';
    trip.endedAt = new Date();
    await trip.save();
    await Shuttle.findByIdAndUpdate(trip.shuttle, { serviceState: 'IDLE' });

    emitSafe([`route:${trip.route.toString()}`, 'fleet:public', 'role:ADMIN'], 'trip:ended', {
      tripId: trip._id.toString(),
      shuttleId: trip.shuttle.toString(),
      routeId: trip.route.toString(),
      trip,
    });
  }

  broadcastSimStatuses();
  return { stopped: true, hadRunner: Boolean(sim) };
}

export function stopAllSimulations() {
  for (const sim of activeSimulations.values()) {
    if (sim.timer) clearInterval(sim.timer);
  }
  activeSimulations.clear();
}
