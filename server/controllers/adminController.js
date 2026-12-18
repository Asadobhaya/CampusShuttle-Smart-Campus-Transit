import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Route } from '../models/Route.js';
import { Stop } from '../models/Stop.js';
import { Shuttle } from '../models/Shuttle.js';
import { Trip } from '../models/Trip.js';
import { Alert } from '../models/Alert.js';
import { StopCheckIn } from '../models/StopCheckIn.js';
import { buildCsv } from '../utils/csv.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { assertUniqueUserIdentity } from '../utils/userIdentity.js';

export const getAdminStats = asyncHandler(async (_req, res) => {
  const now = new Date();
  const [
    totalStudents,
    approvedDrivers,
    pendingDrivers,
    totalShuttles,
    activeShuttles,
    totalRoutes,
    totalStops,
    activeTrips,
    activeAlerts,
    waitingCheckIns,
  ] = await Promise.all([
    User.countDocuments({ role: 'STUDENT', isActive: true }),
    User.countDocuments({ role: 'DRIVER', driverApprovalStatus: 'APPROVED', isActive: true }),
    User.countDocuments({ role: 'DRIVER', driverApprovalStatus: 'PENDING' }),
    Shuttle.countDocuments({ isActive: true }),
    Shuttle.countDocuments({ isActive: true, serviceState: 'ACTIVE' }),
    Route.countDocuments({ isActive: true }),
    Stop.countDocuments({ isActive: true }),
    Trip.countDocuments({ status: { $in: ['ACTIVE', 'PAUSED'] } }),
    Alert.countDocuments({ status: 'ACTIVE' }),
    StopCheckIn.countDocuments({ state: 'WAITING', expiresAt: { $gt: now } }),
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalStudents,
      approvedDrivers,
      pendingDrivers,
      totalShuttles,
      activeShuttles,
      totalRoutes,
      totalStops,
      activeTrips,
      activeAlerts,
      waitingCheckIns,
    },
  });
});

export const listUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.driverApprovalStatus) filter.driverApprovalStatus = req.query.driverApprovalStatus;

  const users = await User.find(filter)
    .populate('assignedShuttle', 'busNumber plateNumber')
    .populate('assignedRoute', 'name code direction')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: users.length, users });
});

export const createUserByAdmin = asyncHandler(async (req, res) => {
  const normalizedEmail = req.body.email.trim().toLowerCase();
  const normalizedRegNo = req.body.registrationNumber?.trim() || null;

  await assertUniqueUserIdentity({
    email: normalizedEmail,
    registrationNumber: normalizedRegNo,
  });

  const role = req.body.role || 'DRIVER';
  const passwordHash = await bcrypt.hash(req.body.password, 10);

  const user = await User.create({
    name: req.body.name.trim(),
    email: normalizedEmail,
    passwordHash,
    role,
    registrationNumber: normalizedRegNo,
    phone: req.body.phone?.trim() || null,
    phoneApproved: Boolean(req.body.phoneApproved),
    driverApprovalStatus:
      role === 'DRIVER' ? req.body.driverApprovalStatus || 'APPROVED' : 'NOT_APPLICABLE',
    assignedShuttle: req.body.assignedShuttle || null,
    assignedRoute: req.body.assignedRoute || null,
    isActive: true,
  });

  if (role === 'DRIVER' && user.assignedShuttle) {
    await Shuttle.findByIdAndUpdate(user.assignedShuttle, {
      assignedDriver: user._id,
      ...(user.assignedRoute ? { assignedRoute: user.assignedRoute } : {}),
    });
  }

  res.status(201).json({ success: true, user });
});

export const approveDriver = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);
  if (user.role !== 'DRIVER') {
    throw new AppError('Driver approval applies only to DRIVER accounts.', 400);
  }

  user.driverApprovalStatus = req.body.status;
  await user.save();

  res.status(200).json({
    success: true,
    message: `Driver status updated to ${user.driverApprovalStatus}.`,
    user,
  });
});

export const updateUserByAdmin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);

  if (req.body.registrationNumber !== undefined) {
    const nextReg = req.body.registrationNumber?.trim() || null;
    if (nextReg) {
      await assertUniqueUserIdentity({
        registrationNumber: nextReg,
        excludeUserId: user._id,
      });
    }
    user.registrationNumber = nextReg;
  }

  const allowed = ['name', 'role', 'phone', 'phoneApproved', 'isActive', 'assignedShuttle', 'assignedRoute', 'driverApprovalStatus'];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) {
      user[field] = req.body[field] === '' ? null : req.body[field];
    }
  });

  if (user.role !== 'DRIVER') {
    user.driverApprovalStatus = 'NOT_APPLICABLE';
  } else if (user.driverApprovalStatus === 'NOT_APPLICABLE') {
    user.driverApprovalStatus = 'PENDING';
  }

  await user.save();

  if (user.role === 'DRIVER' && user.assignedShuttle) {
    await Shuttle.findByIdAndUpdate(user.assignedShuttle, {
      assignedDriver: user._id,
      ...(user.assignedRoute ? { assignedRoute: user.assignedRoute } : {}),
    });
  }

  const populated = await User.findById(user._id)
    .populate('assignedShuttle', 'busNumber plateNumber')
    .populate('assignedRoute', 'name code direction');

  res.status(200).json({ success: true, user: populated });
});

export const deleteUserByAdmin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);

  if (user._id.toString() === req.user._id.toString()) {
    throw new AppError('You cannot delete your own currently signed-in admin account.', 400);
  }

  await Promise.all([
    Shuttle.updateMany({ assignedDriver: user._id }, { $set: { assignedDriver: null } }),
    StopCheckIn.deleteMany({ student: user._id }),
    User.findByIdAndDelete(user._id),
  ]);

  res.status(200).json({
    success: true,
    message: `Removed user ${user.name} (${user.email}).`,
  });
});

function buildAlertFilter(query) {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;
  if (query.severity) filter.severity = query.severity;
  if (query.route) filter.affectedRoute = query.route;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) filter.createdAt.$lte = new Date(query.to);
  }
  return filter;
}

export const getDelayLogs = asyncHandler(async (req, res) => {
  const filter = buildAlertFilter(req.query);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));

  const [total, logs] = await Promise.all([
    Alert.countDocuments(filter),
    Alert.find(filter)
      .populate('affectedRoute', 'name code')
      .populate('affectedShuttle', 'busNumber plateNumber')
      .populate('reportedBy', 'name email role')
      .populate('resolvedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ]);

  res.status(200).json({
    success: true,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
    logs,
  });
});

export const exportDelayLogsCsv = asyncHandler(async (req, res) => {
  const filter = buildAlertFilter(req.query);
  const logs = await Alert.find(filter)
    .populate('affectedRoute', 'name code')
    .populate('affectedShuttle', 'busNumber plateNumber')
    .populate('reportedBy', 'name email role')
    .sort({ createdAt: -1 })
    .limit(1000);

  const rows = logs.map((log) => ({
    id: log._id.toString(),
    createdAt: log.createdAt?.toISOString() || '',
    category: log.category,
    severity: log.severity,
    status: log.status,
    title: log.title,
    message: log.message,
    route: log.affectedRoute ? `${log.affectedRoute.code} - ${log.affectedRoute.name}` : 'All/General',
    shuttle: log.affectedShuttle ? log.affectedShuttle.busNumber : 'N/A',
    reportedBy: log.reportedBy ? `${log.reportedBy.name} (${log.reportedBy.role})` : 'Unknown',
    resolvedAt: log.resolvedAt ? log.resolvedAt.toISOString() : '',
  }));

  const csv = buildCsv(
    [
      { key: 'id', label: 'Alert ID' },
      { key: 'createdAt', label: 'Created At (UTC)' },
      { key: 'category', label: 'Category' },
      { key: 'severity', label: 'Severity' },
      { key: 'status', label: 'Status' },
      { key: 'title', label: 'Title' },
      { key: 'message', label: 'Message' },
      { key: 'route', label: 'Route' },
      { key: 'shuttle', label: 'Shuttle' },
      { key: 'reportedBy', label: 'Reported By' },
      { key: 'resolvedAt', label: 'Resolved At (UTC)' },
    ],
    rows
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="campusshuttle-delay-logs.csv"');
  res.status(200).send(csv);
});
