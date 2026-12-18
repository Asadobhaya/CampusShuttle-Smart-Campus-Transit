import { Route } from '../models/Route.js';
import { emitSafe } from '../sockets/socketServer.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const listRoutes = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.direction) filter.direction = req.query.direction;
  if (req.query.sector) filter.sector = req.query.sector;
  if (req.query.activeOnly !== 'false') filter.isActive = true;

  const routes = await Route.find(filter)
    .populate('stops.stop')
    .sort({ code: 1 });

  res.status(200).json({ success: true, count: routes.length, routes });
});

export const getRouteById = asyncHandler(async (req, res) => {
  const route = await Route.findById(req.params.id).populate('stops.stop');
  if (!route) throw new AppError('Route not found.', 404);
  res.status(200).json({ success: true, route });
});

export const createRoute = asyncHandler(async (req, res) => {
  const code = req.body.code.trim().toUpperCase();
  const duplicate = await Route.findOne({ code });
  if (duplicate) throw new AppError(`Route code ${code} already exists.`, 409);

  const route = await Route.create({
    name: req.body.name.trim(),
    code,
    direction: req.body.direction || 'TO_IST',
    sector: req.body.sector.trim(),
    description: req.body.description?.trim() || '',
    stops: Array.isArray(req.body.stops) ? req.body.stops : [],
    geometry: Array.isArray(req.body.geometry) ? req.body.geometry : [],
    estimatedDurationMinutes: Number(req.body.estimatedDurationMinutes) || 40,
    isDemoRoute: req.body.isDemoRoute !== undefined ? Boolean(req.body.isDemoRoute) : true,
    disclaimer:
      req.body.disclaimer?.trim() ||
      'Sample academic corridor route for CampusShuttle demonstration; not an official IST transport route.',
    isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
  });

  const populated = await Route.findById(route._id).populate('stops.stop');
  emitSafe(['fleet:public', 'role:ADMIN'], 'route:changed', { action: 'created', routeId: route._id.toString() });
  res.status(201).json({ success: true, route: populated });
});

export const updateRoute = asyncHandler(async (req, res) => {
  const route = await Route.findById(req.params.id);
  if (!route) throw new AppError('Route not found.', 404);

  const fields = [
    'name',
    'direction',
    'sector',
    'description',
    'stops',
    'geometry',
    'estimatedDurationMinutes',
    'isDemoRoute',
    'disclaimer',
    'isActive',
  ];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) route[f] = req.body[f];
  });
  if (req.body.code !== undefined) route.code = req.body.code.trim().toUpperCase();

  await route.save();
  const populated = await Route.findById(route._id).populate('stops.stop');
  emitSafe(['fleet:public', 'role:ADMIN'], 'route:changed', { action: 'updated', routeId: route._id.toString() });
  res.status(200).json({ success: true, route: populated });
});

export const deleteRoute = asyncHandler(async (req, res) => {
  const route = await Route.findByIdAndDelete(req.params.id);
  if (!route) throw new AppError('Route not found.', 404);
  emitSafe(['fleet:public', 'role:ADMIN'], 'route:changed', { action: 'deleted', routeId: route._id.toString() });
  res.status(200).json({ success: true, message: 'Route deleted.' });
});
