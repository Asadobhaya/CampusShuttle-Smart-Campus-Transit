import {
  getSimulationStatuses,
  pauseSimulation,
  resetSimulation,
  resumeSimulation,
  setSimulationSpeed,
  startSimulation,
  stopSimulation,
} from '../services/simulationService.js';
import { asyncHandler } from '../utils/errors.js';

export const getSimStatus = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    simulations: getSimulationStatuses(),
  });
});

export const startSim = asyncHandler(async (req, res) => {
  const result = await startSimulation({
    shuttleId: req.body.shuttleId,
    routeId: req.body.routeId,
    adminUserId: req.user._id,
    speedMultiplier: req.body.speedMultiplier,
  });
  res.status(201).json({ success: true, ...result });
});

export const pauseSim = asyncHandler(async (req, res) => {
  const simulation = await pauseSimulation(req.params.tripId);
  res.status(200).json({ success: true, simulation });
});

export const resumeSim = asyncHandler(async (req, res) => {
  const simulation = await resumeSimulation(req.params.tripId);
  res.status(200).json({ success: true, simulation });
});

export const resetSim = asyncHandler(async (req, res) => {
  const simulation = await resetSimulation(req.params.tripId);
  res.status(200).json({ success: true, simulation });
});

export const stopSim = asyncHandler(async (req, res) => {
  const result = await stopSimulation(req.params.tripId);
  res.status(200).json({ success: true, ...result });
});

export const speedSim = asyncHandler(async (req, res) => {
  const simulation = await setSimulationSpeed(req.params.tripId, req.body.speedMultiplier);
  res.status(200).json({ success: true, simulation });
});
