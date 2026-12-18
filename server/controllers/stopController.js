import { Stop } from '../models/Stop.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const listStops = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.sector) filter.sector = req.query.sector;
  if (req.query.activeOnly !== 'false') filter.isActive = true;

  const stops = await Stop.find(filter).sort({ sector: 1, name: 1 });
  res.status(200).json({ success: true, count: stops.length, stops });
});

export const getStopById = asyncHandler(async (req, res) => {
  const stop = await Stop.findById(req.params.id);
  if (!stop) throw new AppError('Stop not found.', 404);
  res.status(200).json({ success: true, stop });
});

export const createStop = asyncHandler(async (req, res) => {
  const code = req.body.code.trim().toUpperCase();
  const duplicate = await Stop.findOne({ code });
  if (duplicate) throw new AppError(`Stop code ${code} already exists.`, 409);

  const stop = await Stop.create({
    name: req.body.name.trim(),
    code,
    sector: req.body.sector.trim(),
    description: req.body.description?.trim() || '',
    lat: Number(req.body.lat),
    lng: Number(req.body.lng),
    coordinateSource: req.body.coordinateSource || 'APPROXIMATE_DEMO',
    coordinateSourceUrl: req.body.coordinateSourceUrl?.trim() || 'Approximate demo coordinate',
    isCampusStop: Boolean(req.body.isCampusStop),
    isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
  });

  res.status(201).json({ success: true, stop });
});

export const updateStop = asyncHandler(async (req, res) => {
  const stop = await Stop.findById(req.params.id);
  if (!stop) throw new AppError('Stop not found.', 404);

  const fields = ['name', 'sector', 'description', 'coordinateSource', 'coordinateSourceUrl', 'isCampusStop', 'isActive'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) stop[f] = req.body[f];
  });
  if (req.body.code !== undefined) stop.code = req.body.code.trim().toUpperCase();
  if (req.body.lat !== undefined) stop.lat = Number(req.body.lat);
  if (req.body.lng !== undefined) stop.lng = Number(req.body.lng);

  await stop.save();
  res.status(200).json({ success: true, stop });
});

export const deleteStop = asyncHandler(async (req, res) => {
  const stop = await Stop.findByIdAndDelete(req.params.id);
  if (!stop) throw new AppError('Stop not found.', 404);
  res.status(200).json({ success: true, message: 'Stop deleted.' });
});
