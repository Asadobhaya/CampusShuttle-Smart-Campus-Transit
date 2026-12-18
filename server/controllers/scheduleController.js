import { Schedule } from '../models/Schedule.js';
import { Route } from '../models/Route.js';
import { emitSafe } from '../sockets/socketServer.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const listSchedules = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.activeOnly !== 'false') filter.isActive = true;
  if (req.query.shift) filter.shift = req.query.shift;
  if (req.query.route) filter.route = req.query.route;
  if (req.query.sector) filter.sector = new RegExp(req.query.sector.trim(), 'i');
  if (req.query.timeFrom || req.query.timeTo) {
    filter.departureTime = {};
    if (req.query.timeFrom) filter.departureTime.$gte = req.query.timeFrom;
    if (req.query.timeTo) filter.departureTime.$lte = req.query.timeTo;
  }

  if (req.query.stop) {
    const matchingRoutes = await Route.find({ 'stops.stop': req.query.stop }).select('_id');
    const routeIds = matchingRoutes.map((r) => r._id);
    if (filter.route) {
      filter.route = routeIds.some((id) => id.toString() === filter.route) ? filter.route : null;
    } else {
      filter.route = { $in: routeIds };
    }
  }

  const schedules = await Schedule.find(filter)
    .populate({
      path: 'route',
      select: 'name code direction sector estimatedDurationMinutes stops',
      populate: { path: 'stops.stop', select: 'name code sector' },
    })
    .populate('shuttle', 'busNumber plateNumber occupancy serviceState')
    .sort({ departureTime: 1 });

  res.status(200).json({ success: true, count: schedules.length, schedules });
});

export const createSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.create({
    route: req.body.route,
    shuttle: req.body.shuttle || null,
    shift: req.body.shift,
    departureTime: req.body.departureTime,
    arrivalTime: req.body.arrivalTime,
    daysOfWeek: req.body.daysOfWeek || ['MON', 'TUE', 'WED', 'THU', 'FRI'],
    sector: req.body.sector?.trim() || '',
    notes: req.body.notes?.trim() || '',
    isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
  });

  const populated = await Schedule.findById(schedule._id)
    .populate('route', 'name code direction sector')
    .populate('shuttle', 'busNumber plateNumber');

  emitSafe(['fleet:public', 'role:ADMIN'], 'schedule:changed', { action: 'created', scheduleId: schedule._id.toString() });
  res.status(201).json({ success: true, schedule: populated });
});

export const updateSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(req.params.id);
  if (!schedule) throw new AppError('Schedule not found.', 404);

  const fields = ['route', 'shuttle', 'shift', 'departureTime', 'arrivalTime', 'daysOfWeek', 'sector', 'notes', 'isActive'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) schedule[f] = req.body[f];
  });

  await schedule.save();
  const populated = await Schedule.findById(schedule._id)
    .populate('route', 'name code direction sector')
    .populate('shuttle', 'busNumber plateNumber');

  emitSafe(['fleet:public', 'role:ADMIN'], 'schedule:changed', { action: 'updated', scheduleId: schedule._id.toString() });
  res.status(200).json({ success: true, schedule: populated });
});

export const deleteSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findByIdAndDelete(req.params.id);
  if (!schedule) throw new AppError('Schedule not found.', 404);
  emitSafe(['fleet:public', 'role:ADMIN'], 'schedule:changed', { action: 'deleted', scheduleId: schedule._id.toString() });
  res.status(200).json({ success: true, message: 'Schedule deleted.' });
});
