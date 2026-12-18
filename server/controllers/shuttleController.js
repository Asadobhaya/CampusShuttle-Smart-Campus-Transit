import { Shuttle } from '../models/Shuttle.js';
import { OccupancyReport } from '../models/OccupancyReport.js';
import { User } from '../models/User.js';
import { emitSafe } from '../sockets/socketServer.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const listShuttles = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.activeOnly !== 'false') filter.isActive = true;
  if (req.query.route) filter.assignedRoute = req.query.route;

  const shuttles = await Shuttle.find(filter)
    .populate('assignedDriver', 'name email phone phoneApproved driverApprovalStatus')
    .populate('assignedRoute', 'name code direction sector')
    .sort({ busNumber: 1 });

  // Strip unapproved phone numbers from non-admin public/student views
  const sanitized = shuttles.map((s) => {
    const obj = s.toJSON();
    if (obj.assignedDriver && (!obj.assignedDriver.phoneApproved || req.user?.role !== 'ADMIN')) {
      if (!obj.assignedDriver.phoneApproved) {
        obj.assignedDriver.phone = null;
      }
    }
    return obj;
  });

  res.status(200).json({ success: true, count: sanitized.length, shuttles: sanitized });
});

export const getShuttleById = asyncHandler(async (req, res) => {
  const shuttle = await Shuttle.findById(req.params.id)
    .populate('assignedDriver', 'name email phone phoneApproved')
    .populate('assignedRoute', 'name code direction sector');
  if (!shuttle) throw new AppError('Shuttle not found.', 404);
  res.status(200).json({ success: true, shuttle });
});

export const createShuttle = asyncHandler(async (req, res) => {
  const busNumber = req.body.busNumber.trim().toUpperCase();
  const plateNumber = req.body.plateNumber.trim().toUpperCase();

  const duplicate = await Shuttle.findOne({ $or: [{ busNumber }, { plateNumber }] });
  if (duplicate) {
    throw new AppError('A shuttle with this bus number or plate number already exists.', 409);
  }

  const shuttle = await Shuttle.create({
    busNumber,
    plateNumber,
    capacity: Number(req.body.capacity) || 40,
    assignedDriver: req.body.assignedDriver || null,
    assignedRoute: req.body.assignedRoute || null,
    serviceState: req.body.serviceState || 'IDLE',
    isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
  });

  if (shuttle.assignedDriver) {
    await User.findByIdAndUpdate(shuttle.assignedDriver, {
      assignedShuttle: shuttle._id,
      ...(shuttle.assignedRoute ? { assignedRoute: shuttle.assignedRoute } : {}),
    });
  }

  const populated = await Shuttle.findById(shuttle._id)
    .populate('assignedDriver', 'name email')
    .populate('assignedRoute', 'name code direction');

  res.status(201).json({ success: true, shuttle: populated });
});

export const updateShuttle = asyncHandler(async (req, res) => {
  const shuttle = await Shuttle.findById(req.params.id);
  if (!shuttle) throw new AppError('Shuttle not found.', 404);

  const previousDriverId = shuttle.assignedDriver?.toString() || null;

  if (req.body.busNumber !== undefined) shuttle.busNumber = req.body.busNumber.trim().toUpperCase();
  if (req.body.plateNumber !== undefined) shuttle.plateNumber = req.body.plateNumber.trim().toUpperCase();
  if (req.body.capacity !== undefined) shuttle.capacity = Number(req.body.capacity);
  if (req.body.assignedDriver !== undefined) shuttle.assignedDriver = req.body.assignedDriver || null;
  if (req.body.assignedRoute !== undefined) shuttle.assignedRoute = req.body.assignedRoute || null;
  if (req.body.serviceState !== undefined) shuttle.serviceState = req.body.serviceState;
  if (req.body.isActive !== undefined) shuttle.isActive = Boolean(req.body.isActive);

  await shuttle.save();

  // Keep User assignment fields synchronized
  if (previousDriverId && previousDriverId !== shuttle.assignedDriver?.toString()) {
    await User.findByIdAndUpdate(previousDriverId, {
      $unset: {},
      assignedShuttle: null,
      assignedRoute: null,
    });
  }
  if (shuttle.assignedDriver) {
    await User.findByIdAndUpdate(shuttle.assignedDriver, {
      assignedShuttle: shuttle._id,
      assignedRoute: shuttle.assignedRoute || null,
    });
  }

  const populated = await Shuttle.findById(shuttle._id)
    .populate('assignedDriver', 'name email')
    .populate('assignedRoute', 'name code direction');

  res.status(200).json({ success: true, shuttle: populated });
});

export const deleteShuttle = asyncHandler(async (req, res) => {
  const shuttle = await Shuttle.findByIdAndDelete(req.params.id);
  if (!shuttle) throw new AppError('Shuttle not found.', 404);
  if (shuttle.assignedDriver) {
    await User.findByIdAndUpdate(shuttle.assignedDriver, { assignedShuttle: null });
  }
  res.status(200).json({ success: true, message: 'Shuttle deleted.' });
});

export const updateOfficialOccupancy = asyncHandler(async (req, res) => {
  const shuttle = await Shuttle.findById(req.params.id);
  if (!shuttle) throw new AppError('Shuttle not found.', 404);

  if (req.user.role === 'DRIVER') {
    const isAssigned =
      shuttle.assignedDriver?.toString() === req.user._id.toString() ||
      req.user.assignedShuttle?.toString() === shuttle._id.toString();
    if (!isAssigned) {
      throw new AppError('Forbidden: You can only update occupancy for your assigned shuttle.', 403);
    }
  }

  const source = req.user.role === 'ADMIN' ? 'ADMIN_OFFICIAL' : 'DRIVER_OFFICIAL';
  shuttle.occupancy = req.body.occupancy;
  shuttle.occupancySource = source;
  shuttle.occupancyUpdatedAt = new Date();
  await shuttle.save();

  const report = await OccupancyReport.create({
    shuttle: shuttle._id,
    route: shuttle.assignedRoute,
    reportedBy: req.user._id,
    reporterRole: req.user.role,
    occupancy: req.body.occupancy,
    isOfficial: true,
    note: req.body.note?.trim() || 'Official seat status update',
  });

  emitSafe(
    [
      shuttle.assignedRoute ? `route:${shuttle.assignedRoute.toString()}` : null,
      'fleet:public',
      'role:ADMIN',
    ].filter(Boolean),
    'occupancy:updated',
    {
      shuttleId: shuttle._id.toString(),
      occupancy: shuttle.occupancy,
      occupancySource: shuttle.occupancySource,
      occupancyUpdatedAt: shuttle.occupancyUpdatedAt,
      isOfficial: true,
      report,
    }
  );

  res.status(200).json({
    success: true,
    message: `Shuttle ${shuttle.busNumber} occupancy updated to ${shuttle.occupancy}.`,
    shuttle,
    report,
  });
});
