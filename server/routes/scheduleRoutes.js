import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createSchedule,
  deleteSchedule,
  listSchedules,
  updateSchedule,
} from '../controllers/scheduleController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { SHIFTS } from '../models/Schedule.js';

const router = Router();

router.get('/', listSchedules);

router.post(
  '/',
  authenticate,
  requireRole('ADMIN'),
  [
    body('route').isMongoId().withMessage('Valid route ID is required.'),
    body('shift').isIn(SHIFTS).withMessage('Valid shift is required.'),
    body('departureTime').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Use HH:mm format.'),
    body('arrivalTime').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Use HH:mm format.'),
  ],
  validateRequest,
  createSchedule
);

router.patch(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  [
    param('id').isMongoId(),
    body('shift').optional().isIn(SHIFTS),
    body('departureTime').optional().matches(/^([01]\d|2[0-3]):[0-5]\d$/),
    body('arrivalTime').optional().matches(/^([01]\d|2[0-3]):[0-5]\d$/),
  ],
  validateRequest,
  updateSchedule
);

router.delete('/:id', authenticate, requireRole('ADMIN'), [param('id').isMongoId()], validateRequest, deleteSchedule);

export default router;
