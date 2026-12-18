import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  approveDriver,
  createUserByAdmin,
  deleteUserByAdmin,
  exportDelayLogsCsv,
  getAdminStats,
  getDelayLogs,
  listUsers,
  updateUserByAdmin,
} from '../controllers/adminController.js';
import {
  getSimStatus,
  pauseSim,
  resetSim,
  resumeSim,
  speedSim,
  startSim,
  stopSim,
} from '../controllers/simulationController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { DRIVER_APPROVAL_STATUSES, ROLES } from '../models/User.js';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/stats', getAdminStats);
router.get('/users', listUsers);

router.post(
  '/users',
  [
    body('name').trim().isLength({ min: 2, max: 80 }),
    body('email').trim().isEmail(),
    body('password').isLength({ min: 8, max: 100 }),
    body('role').isIn(ROLES),
    body('registrationNumber').optional({ values: 'falsy' }).trim().isLength({ max: 30 }),
    body('driverApprovalStatus').optional().isIn(DRIVER_APPROVAL_STATUSES),
    body('assignedShuttle').optional({ values: 'falsy' }).isMongoId(),
    body('assignedRoute').optional({ values: 'falsy' }).isMongoId(),
  ],
  validateRequest,
  createUserByAdmin
);

router.patch(
  '/users/:id/approve-driver',
  [
    param('id').isMongoId(),
    body('status').isIn(['APPROVED', 'REJECTED', 'PENDING']),
  ],
  validateRequest,
  approveDriver
);

router.patch(
  '/users/:id',
  [
    param('id').isMongoId(),
    body('role').optional().isIn(ROLES),
    body('registrationNumber').optional({ values: 'falsy' }).trim().isLength({ max: 30 }),
    body('driverApprovalStatus').optional().isIn(DRIVER_APPROVAL_STATUSES),
    body('assignedShuttle').optional({ values: 'falsy' }).isMongoId(),
    body('assignedRoute').optional({ values: 'falsy' }).isMongoId(),
  ],
  validateRequest,
  updateUserByAdmin
);

router.delete('/users/:id', [param('id').isMongoId()], validateRequest, deleteUserByAdmin);

router.get('/delay-logs', getDelayLogs);
router.get('/delay-logs/export.csv', exportDelayLogsCsv);

// Server-side Demo Simulation Engine controls (ADMIN only)
router.get('/simulation/status', getSimStatus);
router.post(
  '/simulation/start',
  [
    body('shuttleId').isMongoId().withMessage('Valid shuttleId is required.'),
    body('routeId').isMongoId().withMessage('Valid routeId is required.'),
    body('speedMultiplier').optional().isFloat({ min: 0.5, max: 8 }),
  ],
  validateRequest,
  startSim
);
router.post('/simulation/:tripId/pause', [param('tripId').isMongoId()], validateRequest, pauseSim);
router.post('/simulation/:tripId/resume', [param('tripId').isMongoId()], validateRequest, resumeSim);
router.post('/simulation/:tripId/reset', [param('tripId').isMongoId()], validateRequest, resetSim);
router.post('/simulation/:tripId/stop', [param('tripId').isMongoId()], validateRequest, stopSim);
router.patch(
  '/simulation/:tripId/speed',
  [
    param('tripId').isMongoId(),
    body('speedMultiplier').isFloat({ min: 0.5, max: 8 }).withMessage('Speed must be between 0.5 and 8.'),
  ],
  validateRequest,
  speedSim
);

export default router;
