import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createStop,
  deleteStop,
  getStopById,
  listStops,
  updateStop,
} from '../controllers/stopController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { COORDINATE_SOURCES } from '../models/Stop.js';

const router = Router();

router.get('/', listStops);
router.get('/:id', [param('id').isMongoId().withMessage('Invalid stop ID.')], validateRequest, getStopById);

router.post(
  '/',
  authenticate,
  requireRole('ADMIN'),
  [
    body('name').trim().notEmpty().withMessage('Stop name is required.'),
    body('code').trim().notEmpty().withMessage('Stop code is required.'),
    body('sector').trim().notEmpty().withMessage('Sector is required.'),
    body('lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required.'),
    body('lng').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required.'),
    body('coordinateSource').optional().isIn(COORDINATE_SOURCES),
  ],
  validateRequest,
  createStop
);

router.patch(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  [
    param('id').isMongoId().withMessage('Invalid stop ID.'),
    body('lat').optional().isFloat({ min: -90, max: 90 }),
    body('lng').optional().isFloat({ min: -180, max: 180 }),
    body('coordinateSource').optional().isIn(COORDINATE_SOURCES),
  ],
  validateRequest,
  updateStop
);

router.delete(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  [param('id').isMongoId().withMessage('Invalid stop ID.')],
  validateRequest,
  deleteStop
);

export default router;
