import { Alert } from '../models/Alert.js';
import { Notification } from '../models/Notification.js';
import { emitSafe } from '../sockets/socketServer.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const listAlerts = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.severity) filter.severity = req.query.severity;
  if (req.query.route) filter.affectedRoute = req.query.route;

  const alerts = await Alert.find(filter)
    .populate('affectedRoute', 'name code direction')
    .populate('affectedShuttle', 'busNumber plateNumber')
    .populate('reportedBy', 'name role')
    .populate('resolvedBy', 'name role')
    .sort({ createdAt: -1 })
    .limit(100);

  res.status(200).json({ success: true, count: alerts.length, alerts });
});

export const createAlert = asyncHandler(async (req, res) => {
  const { title, message, category, severity, affectedRoute, affectedShuttle, expiresAt } = req.body;

  if (req.user.role === 'DRIVER') {
    const driverRoute = req.user.assignedRoute?.toString();
    const driverShuttle = req.user.assignedShuttle?.toString();
    if (affectedRoute && driverRoute && affectedRoute !== driverRoute) {
      throw new AppError('Forbidden: Drivers can only report alerts for their assigned route.', 403);
    }
    if (affectedShuttle && driverShuttle && affectedShuttle !== driverShuttle) {
      throw new AppError('Forbidden: Drivers can only report alerts for their assigned shuttle.', 403);
    }
  }

  const alert = await Alert.create({
    title: title.trim(),
    message: message.trim(),
    category: category || 'GENERAL',
    severity: severity || 'INFO',
    affectedRoute:
      affectedRoute || (req.user.role === 'DRIVER' ? req.user.assignedRoute : null) || null,
    affectedShuttle:
      affectedShuttle || (req.user.role === 'DRIVER' ? req.user.assignedShuttle : null) || null,
    reportedBy: req.user._id,
    status: 'ACTIVE',
    expiresAt: expiresAt ? new Date(expiresAt) : null,
  });

  await Notification.create({
    targetRole: 'ALL',
    targetRoute: alert.affectedRoute,
    title: `[${alert.severity}] ${alert.title}`,
    message: alert.message,
    type: 'ALERT',
    relatedAlert: alert._id,
  });

  const populated = await Alert.findById(alert._id)
    .populate('affectedRoute', 'name code direction')
    .populate('affectedShuttle', 'busNumber plateNumber')
    .populate('reportedBy', 'name role');

  emitSafe(
    [
      alert.affectedRoute ? `route:${alert.affectedRoute.toString()}` : null,
      'fleet:public',
      'role:ADMIN',
    ].filter(Boolean),
    'alert:created',
    { alert: populated }
  );

  res.status(201).json({ success: true, alert: populated });
});

export const resolveAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.findById(req.params.id);
  if (!alert) throw new AppError('Alert not found.', 404);

  if (req.user.role === 'DRIVER' && alert.reportedBy.toString() !== req.user._id.toString()) {
    throw new AppError('Forbidden: Drivers can only resolve alerts they created.', 403);
  }

  if (alert.status === 'RESOLVED') {
    throw new AppError('Alert is already resolved.', 400);
  }

  alert.status = 'RESOLVED';
  alert.resolvedAt = new Date();
  alert.resolvedBy = req.user._id;
  await alert.save();

  emitSafe(
    [
      alert.affectedRoute ? `route:${alert.affectedRoute.toString()}` : null,
      'fleet:public',
      'role:ADMIN',
    ].filter(Boolean),
    'alert:resolved',
    { alert }
  );

  res.status(200).json({ success: true, message: 'Alert resolved.', alert });
});

export const deleteAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.findByIdAndDelete(req.params.id);
  if (!alert) throw new AppError('Alert not found.', 404);

  emitSafe(['fleet:public', 'role:ADMIN'], 'alert:deleted', { alertId: alert._id.toString() });

  res.status(200).json({ success: true, message: 'Alert deleted.' });
});
