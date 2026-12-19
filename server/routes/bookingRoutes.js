import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  cancelSeatBooking,
  createSeatBooking,
  getBookingInvoice,
  getMyBookings,
  getSeatAvailability,
  listAllBookings,
  payForBookingAndIssueInvoice,
} from '../controllers/bookingController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { PAYMENT_METHODS } from '../models/SeatBooking.js';

const router = Router();

router.use(authenticate);

router.get(
  '/availability',
  [
    query('shuttleId').isMongoId().withMessage('Valid shuttleId is required.'),
    query('travelDate')
      .optional()
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage('travelDate must be YYYY-MM-DD.'),
  ],
  validateRequest,
  getSeatAvailability
);

router.get('/my', getMyBookings);

router.get('/', requireRole('ADMIN'), listAllBookings);

router.post(
  '/',
  requireRole('STUDENT', 'ADMIN'),
  [
    body('routeId').isMongoId().withMessage('Valid routeId is required.'),
    body('shuttleId').isMongoId().withMessage('Valid shuttleId is required.'),
    body('boardingStopId').isMongoId().withMessage('Valid boardingStopId is required.'),
    body('scheduleId').optional({ values: 'falsy' }).isMongoId(),
    body('travelDate')
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage('Travel date must be YYYY-MM-DD.'),
    body('seatNumber').isInt({ min: 1, max: 120 }).withMessage('Valid seat number is required.'),
  ],
  validateRequest,
  createSeatBooking
);

router.post(
  '/:id/pay',
  requireRole('STUDENT', 'ADMIN'),
  [
    param('id').isMongoId(),
    body('paymentMethod').isIn(PAYMENT_METHODS).withMessage('Select a valid payment method.'),
    body('accountHint').optional({ values: 'falsy' }).trim().isLength({ max: 30 }),
  ],
  validateRequest,
  payForBookingAndIssueInvoice
);

router.get(
  '/:id/invoice',
  [param('id').isMongoId()],
  validateRequest,
  getBookingInvoice
);

router.delete(
  '/:id',
  requireRole('STUDENT', 'ADMIN'),
  [param('id').isMongoId()],
  validateRequest,
  cancelSeatBooking
);

export default router;
