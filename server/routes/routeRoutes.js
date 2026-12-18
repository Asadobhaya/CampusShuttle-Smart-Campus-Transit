import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createRoute,
  deleteRoute,
  getRouteById,
  listRoutes,
  updateRoute,
} from '../controllers/routeController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { ROUTE_DIRECTIONS } from '../models/Route.js';

const router = Router();

router.get('/', listRoutes);
router.get('/:id', [param('id').isMongoId().withMessage('Invalid route ID.')], validateRequest, getRouteById);

router.post(
  '/',
  authenticate,
  requireRole('ADMIN'),
  [
    body('name').trim().notEmpty().withMessage('Route name is required.'),
    body('code').trim().notEmpty().withMessage('Route code is required.'),
    body('sector').trim().notEmpty().withMessage('Sector is required.'),
    body('direction').optional().isIn(ROUTE_DIRECTIONS),
    body('estimatedDurationMinutes').optional().isInt({ min: 1, max: 300 }),
  ],
  validateRequest,
  createRoute
);

router.patch(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  [
    param('id').isMongoId().withMessage('Invalid route ID.'),
    body('direction').optional().isIn(ROUTE_DIRECTIONS),
    body('estimatedDurationMinutes').optional().isInt({ min: 1, max: 300 }),
  ],
  validateRequest,
  updateRoute
);

router.delete(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  [param('id').isMongoId().withMessage('Invalid route ID.')],
  validateRequest,
  deleteRoute
);

export default router;
