import { StopCheckIn, DEFAULT_CHECKIN_TTL_MINUTES } from '../models/StopCheckIn.js';
import { Route } from '../models/Route.js';
import { emitSafe } from '../sockets/socketServer.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const getMyCheckIns = asyncHandler(async (req, res) => {
  const now = new Date();

  // Application-level expiry check in addition to MongoDB TTL
  await StopCheckIn.updateMany(
    { student: req.user._id, state: 'WAITING', expiresAt: { $lte: now } },
    { $set: { state: 'EXPIRED' } }
  );

  const checkIns = await StopCheckIn.find({ student: req.user._id })
    .populate('route', 'name code direction')
    .populate('stop', 'name code sector')
    .sort({ createdAt: -1 })
    .limit(15);

  const activeCheckIn = checkIns.find((c) => c.state === 'WAITING' && c.expiresAt > now) || null;

  res.status(200).json({
    success: true,
    activeCheckIn,
    history: checkIns,
  });
});

export const getDriverRouteCheckIns = asyncHandler(async (req, res) => {
  const assignedRouteId = req.user.assignedRoute?.toString();
  if (req.user.role === 'DRIVER' && !assignedRouteId) {
    throw new AppError('No route is currently assigned to your driver account.', 403);
  }

  const targetRouteId = req.query.routeId || assignedRouteId;
  if (req.user.role === 'DRIVER' && targetRouteId !== assignedRouteId) {
    throw new AppError('Forbidden: Drivers can only view check-ins for their assigned route.', 403);
  }

  const now = new Date();
  const active = await StopCheckIn.find({
    route: targetRouteId,
    state: 'WAITING',
    expiresAt: { $gt: now },
  })
    .populate('stop', 'name code sector')
    .select('stop route state expiresAt createdAt');

  const countsByStop = {};
  active.forEach((entry) => {
    const id = entry.stop._id.toString();
    if (!countsByStop[id]) {
      countsByStop[id] = {
        stop: entry.stop,
        waitingCount: 0,
      };
    }
    countsByStop[id].waitingCount += 1;
  });

  res.status(200).json({
    success: true,
    routeId: targetRouteId,
    totalWaiting: active.length,
    stops: Object.values(countsByStop),
  });
});

export const createCheckIn = asyncHandler(async (req, res) => {
  const { routeId, stopId } = req.body;
  const route = await Route.findById(routeId);
  if (!route) throw new AppError('Route not found.', 404);

  const stopOnRoute = route.stops.some((s) => s.stop.toString() === stopId);
  if (!stopOnRoute) {
    throw new AppError('Selected stop does not belong to this route.', 400);
  }

  const now = new Date();
  await StopCheckIn.updateMany(
    { student: req.user._id, state: 'WAITING', expiresAt: { $lte: now } },
    { $set: { state: 'EXPIRED' } }
  );

  const existingActive = await StopCheckIn.findOne({
    student: req.user._id,
    state: 'WAITING',
    expiresAt: { $gt: now },
  });

  if (existingActive) {
    throw new AppError(
      'You already have an active waiting check-in. Cancel it before checking in at another stop.',
      409
    );
  }

  const expiresAt = new Date(now.getTime() + DEFAULT_CHECKIN_TTL_MINUTES * 60 * 1000);
  const checkIn = await StopCheckIn.create({
    student: req.user._id,
    route: routeId,
    stop: stopId,
    state: 'WAITING',
    expiresAt,
  });

  const populated = await StopCheckIn.findById(checkIn._id)
    .populate('route', 'name code direction')
    .populate('stop', 'name code sector');

  // Notify ONLY the owning student, assigned route driver room, and admins
  emitSafe(
    [
      `user:${req.user._id.toString()}`,
      `driver:route:${routeId.toString()}`,
      'role:ADMIN',
    ],
    'checkin:created',
    {
      routeId: routeId.toString(),
      stopId: stopId.toString(),
      checkIn: populated,
    }
  );

  res.status(201).json({
    success: true,
    message: `Checked in at stop. Active for ${DEFAULT_CHECKIN_TTL_MINUTES} minutes.`,
    checkIn: populated,
  });
});

export const cancelCheckIn = asyncHandler(async (req, res) => {
  const checkIn = await StopCheckIn.findById(req.params.id);
  if (!checkIn) throw new AppError('Check-in not found.', 404);

  if (checkIn.student.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
    throw new AppError('Forbidden: You can only cancel your own check-in.', 403);
  }

  if (checkIn.state !== 'WAITING') {
    throw new AppError(`Check-in is already ${checkIn.state}.`, 400);
  }

  checkIn.state = 'CANCELLED';
  await checkIn.save();

  emitSafe(
    [
      `user:${checkIn.student.toString()}`,
      `driver:route:${checkIn.route.toString()}`,
      'role:ADMIN',
    ],
    'checkin:cancelled',
    {
      checkInId: checkIn._id.toString(),
      routeId: checkIn.route.toString(),
      stopId: checkIn.stop.toString(),
      checkIn,
    }
  );

  res.status(200).json({
    success: true,
    message: 'Check-in cancelled.',
    checkIn,
  });
});
