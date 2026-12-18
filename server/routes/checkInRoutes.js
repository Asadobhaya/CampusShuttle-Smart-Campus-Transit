import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  cancelCheckIn,
  createCheckIn,
  getDriverRouteCheckIns,
  getMyCheckIns,
} from '../controllers/checkInController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { reportRateLimiter } from '../middleware/rateLimit.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.get('/my', authenticate, requireRole('STUDENT', 'ADMIN'), getMyCheckIns);
router.get('/driver', authenticate, requireRole('DRIVER', 'ADMIN'), getDriverRouteCheckIns);

router.post(
  '/',
  authenticate,
  requireRole('STUDENT'),
  reportRateLimiter,
  [
    body('routeId').isMongoId().withMessage('Valid routeId is required.'),
    body('stopId').isMongoId().withMessage('Valid stopId is required.'),
  ],
  validateRequest,
  createCheckIn
);

router.patch(
  '/:id/cancel',
  authenticate,
  requireRole('STUDENT', 'ADMIN'),
  [param('id').isMongoId()],
  validateRequest,
  cancelCheckIn
);

export default router;
