import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createShuttle,
  deleteShuttle,
  getShuttleById,
  listShuttles,
  updateOfficialOccupancy,
  updateShuttle,
} from '../controllers/shuttleController.js';
import { authenticate, optionalAuthenticate, requireRole } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { OCCUPANCY_LEVELS, SERVICE_STATES } from '../models/Shuttle.js';

const router = Router();

router.get('/', optionalAuthenticate, listShuttles);
router.get('/:id', optionalAuthenticate, [param('id').isMongoId()], validateRequest, getShuttleById);

router.post(
  '/',
  authenticate,
  requireRole('ADMIN'),
  [
    body('busNumber').trim().notEmpty().withMessage('Bus number is required.'),
    body('plateNumber').trim().notEmpty().withMessage('Plate number is required.'),
    body('capacity').optional().isInt({ min: 8, max: 120 }),
    body('serviceState').optional().isIn(SERVICE_STATES),
  ],
  validateRequest,
  createShuttle
);

router.patch(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  [
    param('id').isMongoId(),
    body('capacity').optional().isInt({ min: 8, max: 120 }),
    body('serviceState').optional().isIn(SERVICE_STATES),
  ],
  validateRequest,
  updateShuttle
);

router.delete('/:id', authenticate, requireRole('ADMIN'), [param('id').isMongoId()], validateRequest, deleteShuttle);

router.patch(
  '/:id/occupancy',
  authenticate,
  requireRole('DRIVER', 'ADMIN'),
  [
    param('id').isMongoId(),
    body('occupancy').isIn(OCCUPANCY_LEVELS).withMessage('Occupancy must be EMPTY, MODERATE, or FULL.'),
    body('note').optional().isString().isLength({ max: 200 }),
  ],
  validateRequest,
  updateOfficialOccupancy
);

export default router;
