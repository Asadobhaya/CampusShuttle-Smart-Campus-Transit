import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createAlert,
  deleteAlert,
  listAlerts,
  resolveAlert,
} from '../controllers/alertController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { ALERT_CATEGORIES, ALERT_SEVERITIES } from '../models/Alert.js';

const router = Router();

router.get('/', listAlerts);

router.post(
  '/',
  authenticate,
  requireRole('DRIVER', 'ADMIN'),
  [
    body('title').trim().isLength({ min: 3, max: 140 }).withMessage('Title must be 3–140 characters.'),
    body('message').trim().isLength({ min: 5, max: 600 }).withMessage('Message must be 5–600 characters.'),
    body('category').optional().isIn(ALERT_CATEGORIES),
    body('severity').optional().isIn(ALERT_SEVERITIES),
    body('affectedRoute').optional({ values: 'falsy' }).isMongoId(),
    body('affectedShuttle').optional({ values: 'falsy' }).isMongoId(),
  ],
  validateRequest,
  createAlert
);

router.patch(
  '/:id/resolve',
  authenticate,
  requireRole('DRIVER', 'ADMIN'),
  [param('id').isMongoId()],
  validateRequest,
  resolveAlert
);

router.delete(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  [param('id').isMongoId()],
  validateRequest,
  deleteAlert
);

export default router;
