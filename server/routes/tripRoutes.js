import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  endTrip,
  getActiveTrips,
  listTrips,
  startTrip,
  updateTripLocation,
} from '../controllers/tripController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { TRACKING_MODES } from '../models/Trip.js';

const router = Router();

router.get('/', listTrips);
router.get('/active', getActiveTrips);

router.post(
  '/start',
  authenticate,
  requireRole('DRIVER', 'ADMIN'),
  [
    body('shuttleId').optional().isMongoId(),
    body('routeId').optional().isMongoId(),
    body('trackingMode').optional().isIn(TRACKING_MODES),
  ],
  validateRequest,
  startTrip
);

router.post(
  '/:id/location',
  authenticate,
  requireRole('DRIVER', 'ADMIN'),
  [
    param('id').isMongoId(),
    body('lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required.'),
    body('lng').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required.'),
    body('heading').optional().isFloat({ min: 0, max: 360 }),
    body('speedKmh').optional().isFloat({ min: 0, max: 150 }),
  ],
  validateRequest,
  updateTripLocation
);

router.post(
  '/:id/end',
  authenticate,
  requireRole('DRIVER', 'ADMIN'),
  [param('id').isMongoId()],
  validateRequest,
  endTrip
);

export default router;
