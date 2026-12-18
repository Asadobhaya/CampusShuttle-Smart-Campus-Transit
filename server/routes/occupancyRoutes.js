import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  getShuttleOccupancyHistory,
  submitOccupancyReport,
} from '../controllers/occupancyController.js';
import { authenticate } from '../middleware/auth.js';
import { reportRateLimiter } from '../middleware/rateLimit.js';
import { validateRequest } from '../middleware/validate.js';
import { OCCUPANCY_LEVELS } from '../models/Shuttle.js';

const router = Router();

router.get(
  '/shuttle/:shuttleId/history',
  [param('shuttleId').isMongoId().withMessage('Invalid shuttle ID.')],
  validateRequest,
  getShuttleOccupancyHistory
);

router.post(
  '/report',
  authenticate,
  reportRateLimiter,
  [
    body('shuttleId').isMongoId().withMessage('Valid shuttleId is required.'),
    body('occupancy').isIn(OCCUPANCY_LEVELS).withMessage('Occupancy must be EMPTY, MODERATE, or FULL.'),
    body('note').optional().isString().isLength({ max: 200 }),
  ],
  validateRequest,
  submitOccupancyReport
);

export default router;
