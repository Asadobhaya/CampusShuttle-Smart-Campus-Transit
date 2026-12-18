import { Trip } from '../models/Trip.js';
import { Shuttle } from '../models/Shuttle.js';
import { Route } from '../models/Route.js';
import { buildTripEtas, computeRouteProgress } from '../services/etaService.js';
import { stopSimulationForTrip } from '../services/simulationService.js';
import { emitSafe } from '../sockets/socketServer.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const listTrips = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.route) filter.route = req.query.route;

  const trips = await Trip.find(filter)
    .populate('shuttle', 'busNumber plateNumber occupancy occupancySource occupancyUpdatedAt serviceState capacity')
    .populate({
      path: 'route',
      populate: { path: 'stops.stop' },
    })
    .populate('driver', 'name email phone phoneApproved')
    .sort({ startedAt: -1 })
    .limit(50);

  res.status(200).json({ success: true, count: trips.length, trips });
});

export const getActiveTrips = asyncHandler(async (req, res) => {
  const filter = { status: { $in: ['ACTIVE', 'PAUSED'] } };
  if (req.query.route) filter.route = req.query.route;

  const trips = await Trip.find(filter)
    .populate('shuttle', 'busNumber plateNumber occupancy occupancySource occupancyUpdatedAt serviceState capacity')
    .populate({
      path: 'route',
      populate: { path: 'stops.stop' },
    })
    .populate('driver', 'name phone phoneApproved')
    .sort({ startedAt: -1 });

  const enriched = trips.map((trip) => {
    const obj = trip.toJSON();
    if (obj.driver && !obj.driver.phoneApproved) {
      obj.driver.phone = null;
    }
    obj.eta = buildTripEtas(trip, trip.route);
    return obj;
  });

  res.status(200).json({ success: true, count: enriched.length, trips: enriched });
});

export const startTrip = asyncHandler(async (req, res) => {
  const shuttleId = req.body.shuttleId || req.user.assignedShuttle;
  const routeId = req.body.routeId || req.user.assignedRoute;
  const trackingMode = req.body.trackingMode || 'NONE';

  if (!shuttleId || !routeId) {
    throw new AppError('Both shuttle and route must be assigned or specified to start a trip.', 400);
  }

  const shuttle = await Shuttle.findById(shuttleId);
  if (!shuttle) throw new AppError('Shuttle not found.', 404);

  const route = await Route.findById(routeId).populate('stops.stop');
  if (!route) throw new AppError('Route not found.', 404);

  if (req.user.role === 'DRIVER') {
    const ownsShuttle =
      shuttle.assignedDriver?.toString() === req.user._id.toString() ||
      req.user.assignedShuttle?.toString() === shuttle._id.toString();
    if (!ownsShuttle) {
      throw new AppError('Forbidden: You can only start a trip for your assigned shuttle.', 403);
    }
    if (req.user.assignedRoute && req.user.assignedRoute.toString() !== route._id.toString()) {
      throw new AppError('Forbidden: You can only start a trip on your assigned route.', 403);
    }
    if (trackingMode === 'DEMO_SIMULATION') {
      throw new AppError('Drivers cannot start a server demo simulation trip; use LIVE_GPS or NONE.', 403);
    }
  }

  const existingActive = await Trip.findOne({
    shuttle: shuttle._id,
    status: { $in: ['ACTIVE', 'PAUSED'] },
  });
  if (existingActive) {
    throw new AppError(`Shuttle ${shuttle.busNumber} already has an active trip.`, 409);
  }

  const driverId = req.user.role === 'DRIVER' ? req.user._id : shuttle.assignedDriver || req.user._id;
  const isDemoSimulation = trackingMode === 'DEMO_SIMULATION';

  const firstStop = [...(route.stops || [])].sort((a, b) => a.sequence - b.sequence)[0]?.stop;
  const initialPosition =
    isDemoSimulation && firstStop
      ? {
          lat: firstStop.lat,
          lng: firstStop.lng,
          heading: 0,
          speedKmh: 30,
          updatedAt: new Date(),
          source: 'DEMO_SIMULATION',
        }
      : {
          lat: null,
          lng: null,
          heading: 0,
          speedKmh: 0,
          updatedAt: null,
          source: 'NONE',
        };

  const trip = await Trip.create({
    shuttle: shuttle._id,
    route: route._id,
    driver: driverId,
    status: 'ACTIVE',
    trackingMode,
    isDemoSimulation,
    startedAt: new Date(),
    currentPosition: initialPosition,
    lastLocationUpdate: isDemoSimulation ? new Date() : null,
  });

  shuttle.serviceState = 'ACTIVE';
  await shuttle.save();

  const populated = await Trip.findById(trip._id)
    .populate('shuttle', 'busNumber plateNumber occupancy occupancySource occupancyUpdatedAt serviceState capacity')
    .populate({ path: 'route', populate: { path: 'stops.stop' } })
    .populate('driver', 'name phone phoneApproved');

  const tripObj = populated.toJSON();
  if (tripObj.driver && !tripObj.driver.phoneApproved) tripObj.driver.phone = null;
  tripObj.eta = buildTripEtas(populated, populated.route);

  emitSafe([`route:${route._id.toString()}`, 'fleet:public', 'role:ADMIN'], 'trip:started', {
    trip: tripObj,
  });

  res.status(201).json({ success: true, trip: tripObj });
});

export const updateTripLocation = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id)
    .populate('shuttle', 'busNumber plateNumber occupancy occupancySource occupancyUpdatedAt serviceState capacity')
    .populate({
      path: 'route',
      populate: { path: 'stops.stop' },
    })
    .populate('driver', 'name phone phoneApproved');
  if (!trip) throw new AppError('Trip not found.', 404);

  if (trip.status === 'ENDED') {
    throw new AppError('Cannot update location on an ended trip.', 400);
  }

  if (req.user.role === 'DRIVER' && trip.driver?._id?.toString() !== req.user._id.toString()) {
    throw new AppError('Forbidden: You can only update location for your own active trip.', 403);
  }

  if (trip.isDemoSimulation) {
    throw new AppError('Cannot send LIVE_GPS location updates to a DEMO_SIMULATION trip.', 409);
  }

  const lat = Number(req.body.lat);
  const lng = Number(req.body.lng);
  const heading = req.body.heading !== undefined ? Number(req.body.heading) : 0;
  const speedKmh = req.body.speedKmh !== undefined ? Number(req.body.speedKmh) : 0;
  const now = new Date();

  const progress = computeRouteProgress(trip.route, lat, lng);

  trip.trackingMode = 'LIVE_GPS';
  trip.isDemoSimulation = false;
  trip.currentPosition = {
    lat,
    lng,
    heading,
    speedKmh,
    updatedAt: now,
    source: 'LIVE_GPS',
  };
  trip.currentStopIndex = progress.currentStopIndex;
  trip.progressPercent = progress.progressPercent;
  trip.lastLocationUpdate = now;

  await trip.save();

  const eta = buildTripEtas(trip, trip.route);
  const tripObj = trip.toJSON();
  if (tripObj.driver && !tripObj.driver.phoneApproved) tripObj.driver.phone = null;
  tripObj.eta = eta;

  emitSafe(
    [`route:${trip.route._id.toString()}`, 'fleet:public', 'role:ADMIN'],
    'trip:location:updated',
    { trip: tripObj, eta }
  );

  res.status(200).json({
    success: true,
    trip: tripObj,
    eta,
  });
});

export const endTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) throw new AppError('Trip not found.', 404);

  if (req.user.role === 'DRIVER' && trip.driver.toString() !== req.user._id.toString()) {
    throw new AppError('Forbidden: You can only end your own trip.', 403);
  }

  if (trip.status === 'ENDED') {
    throw new AppError('This trip has already ended.', 400);
  }

  stopSimulationForTrip(trip._id.toString());

  trip.status = 'ENDED';
  trip.endedAt = new Date();
  await trip.save();

  await Shuttle.findByIdAndUpdate(trip.shuttle, { serviceState: 'IDLE' });

  emitSafe(
    [`route:${trip.route.toString()}`, 'fleet:public', 'role:ADMIN'],
    'trip:ended',
    {
      tripId: trip._id.toString(),
      shuttleId: trip.shuttle.toString(),
      routeId: trip.route.toString(),
      trip,
    }
  );

  res.status(200).json({
    success: true,
    message: 'Trip ended successfully.',
    trip,
  });
});
