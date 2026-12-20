import crypto from 'crypto';
import { Route } from '../models/Route.js';
import { Shuttle } from '../models/Shuttle.js';
import { Stop } from '../models/Stop.js';
import { Schedule } from '../models/Schedule.js';
import { Notification } from '../models/Notification.js';
import {
  PAYMENT_METHODS,
  SeatBooking,
  STANDARD_SEAT_FARE_PKR,
} from '../models/SeatBooking.js';
import { emitSafe } from '../sockets/socketServer.js';
import { AppError, asyncHandler } from '../utils/errors.js';

function generateRef(prefix) {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
}

function populateBooking(query) {
  return query
    .populate('student', 'name email registrationNumber')
    .populate('route', 'name code direction sector estimatedDurationMinutes')
    .populate('shuttle', 'busNumber plateNumber capacity occupancy')
    .populate('boardingStop', 'name code sector')
    .populate('schedule', 'departureTime arrivalTime shift sector notes');
}

function formatInvoicePayload(booking) {
  return {
    invoiceNumber: booking.invoiceNumber,
    bookingCode: booking.bookingCode,
    issuedAt: booking.invoiceIssuedAt || booking.paidAt,
    paidAt: booking.paidAt,
    paymentStatus: booking.paymentStatus,
    paymentMethod: booking.paymentMethod,
    payerAccountHint: booking.payerAccountHint,
    transactionRef: booking.paymentTransactionRef,
    travelDate: booking.travelDate,
    seatNumber: booking.seatNumber,
    farePkr: booking.farePkr,
    currency: 'PKR',
    student: {
      name: booking.student?.name || 'Student',
      email: booking.student?.email || '',
      registrationNumber: booking.student?.registrationNumber || 'N/A',
    },
    route: {
      code: booking.route?.code || '',
      name: booking.route?.name || '',
      direction: booking.route?.direction || '',
    },
    shuttle: {
      busNumber: booking.shuttle?.busNumber || '',
      plateNumber: booking.shuttle?.plateNumber || '',
    },
    boardingStop: {
      name: booking.boardingStop?.name || '',
      code: booking.boardingStop?.code || '',
      sector: booking.boardingStop?.sector || '',
    },
    schedule: booking.schedule
      ? {
          departureTime: booking.schedule.departureTime,
          arrivalTime: booking.schedule.arrivalTime,
          shift: booking.schedule.shift,
        }
      : null,
  };
}

function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export const getSeatAvailability = asyncHandler(async (req, res) => {
  const { shuttleId, travelDate } = req.query;
  const dateStr =
    typeof travelDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(travelDate)
      ? travelDate
      : getTodayIsoDate();

  const shuttle = await Shuttle.findById(shuttleId).select('busNumber plateNumber capacity occupancy assignedRoute');
  if (!shuttle) {
    throw new AppError('Shuttle not found.', 404);
  }

  const isMarkedFullToday = shuttle.occupancy === 'FULL' && dateStr === getTodayIsoDate();

  const activeBookings = await SeatBooking.find({
    shuttle: shuttle._id,
    travelDate: dateStr,
    bookingStatus: { $in: ['RESERVED', 'CONFIRMED'] },
  }).select('seatNumber bookingStatus paymentStatus student');

  const bookedSeats = activeBookings.map((b) => ({
    seatNumber: b.seatNumber,
    bookingStatus: b.bookingStatus,
    paymentStatus: b.paymentStatus,
    isMine: String(b.student) === String(req.user._id),
  }));

  res.status(200).json({
    success: true,
    shuttleId: shuttle._id,
    busNumber: shuttle.busNumber,
    capacity: shuttle.capacity || 40,
    occupancy: shuttle.occupancy || 'EMPTY',
    isMarkedFullToday,
    travelDate: dateStr,
    farePkr: STANDARD_SEAT_FARE_PKR,
    bookedSeats,
  });
});

export const createSeatBooking = asyncHandler(async (req, res) => {
  const { routeId, shuttleId, boardingStopId, scheduleId, travelDate, seatNumber } = req.body;

  const [route, shuttle, stop] = await Promise.all([
    Route.findById(routeId),
    Shuttle.findById(shuttleId),
    Stop.findById(boardingStopId),
  ]);

  if (!route || !route.isActive) throw new AppError('Selected route was not found or is inactive.', 404);
  if (!shuttle || !shuttle.isActive) throw new AppError('Selected shuttle was not found or is inactive.', 404);
  if (!stop || !stop.isActive) throw new AppError('Selected boarding stop was not found.', 404);

  const stopBelongsToRoute = route.stops.some((entry) => String(entry.stop) === String(stop._id));
  if (!stopBelongsToRoute) {
    throw new AppError('Selected boarding stop does not belong to the chosen route.', 400);
  }

  let schedule = null;
  if (scheduleId) {
    schedule = await Schedule.findById(scheduleId);
    if (!schedule) throw new AppError('Selected schedule was not found.', 404);
    if (String(schedule.route) !== String(route._id)) {
      throw new AppError('Selected schedule does not belong to the chosen route.', 400);
    }
  }

  const seatNum = Number(seatNumber);
  const maxSeats = shuttle.capacity || 40;
  if (!Number.isInteger(seatNum) || seatNum < 1 || seatNum > maxSeats) {
    throw new AppError(`Seat number must be between 1 and ${maxSeats} for ${shuttle.busNumber}.`, 400);
  }

  // Block new seat bookings for today if the driver marked this shuttle FULL
  if (shuttle.occupancy === 'FULL' && travelDate === getTodayIsoDate()) {
    throw new AppError(
      `Shuttle ${shuttle.busNumber} is currently marked FULL by the driver for today. Please select another shuttle or a future date.`,
      409
    );
  }

  const existing = await SeatBooking.findOne({
    shuttle: shuttle._id,
    travelDate,
    seatNumber: seatNum,
    bookingStatus: { $in: ['RESERVED', 'CONFIRMED'] },
  });

  if (existing) {
    throw new AppError(`Seat #${seatNum} on ${shuttle.busNumber} is already booked for ${travelDate}.`, 409);
  }

  let booking;
  try {
    booking = await SeatBooking.create({
      bookingCode: generateRef('BK'),
      student: req.user._id,
      route: route._id,
      schedule: schedule?._id || null,
      shuttle: shuttle._id,
      boardingStop: stop._id,
      travelDate,
      seatNumber: seatNum,
      farePkr: STANDARD_SEAT_FARE_PKR,
      bookingStatus: 'RESERVED',
      paymentStatus: 'UNPAID',
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(`Seat #${seatNum} was just reserved by another student.`, 409);
    }
    throw err;
  }

  const populated = await populateBooking(SeatBooking.findById(booking._id));
  emitSafe(null, 'booking:changed', { shuttleId: shuttle._id, travelDate, seatNumber: seatNum });

  res.status(201).json({
    success: true,
    message: `Seat #${seatNum} reserved. Complete payment to confirm and issue your invoice.`,
    booking: populated,
  });
});

export const payForBookingAndIssueInvoice = asyncHandler(async (req, res) => {
  const booking = await SeatBooking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found.', 404);

  if (String(booking.student) !== String(req.user._id) && req.user.role !== 'ADMIN') {
    throw new AppError('You do not have permission to pay for this booking.', 403);
  }

  if (booking.bookingStatus === 'CANCELLED') {
    throw new AppError('Cancelled bookings cannot be paid.', 400);
  }

  if (booking.paymentStatus === 'PAID' && booking.invoiceNumber) {
    const populatedExisting = await populateBooking(SeatBooking.findById(booking._id));
    return res.status(200).json({
      success: true,
      message: `Payment already recorded. Invoice ${populatedExisting.invoiceNumber} is ready.`,
      booking: populatedExisting,
      invoice: formatInvoicePayload(populatedExisting),
    });
  }

  const { paymentMethod, accountHint } = req.body;
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    throw new AppError('Unsupported payment method.', 400);
  }

  const now = new Date();
  booking.paymentMethod = paymentMethod;
  booking.payerAccountHint = accountHint?.trim() || 'Demo Sandbox';
  booking.paymentStatus = 'PAID';
  booking.bookingStatus = 'CONFIRMED';
  booking.paymentTransactionRef = generateRef('TXN');
  booking.invoiceNumber = generateRef('INV-IST');
  booking.paidAt = now;
  booking.invoiceIssuedAt = now;

  await booking.save();

  const populated = await populateBooking(SeatBooking.findById(booking._id));

  await Notification.create({
    targetRole: 'STUDENT',
    targetUser: booking.student,
    targetRoute: booking.route,
    title: `Invoice Issued: ${booking.invoiceNumber}`,
    message: `Payment of PKR ${booking.farePkr} confirmed for Seat #${booking.seatNumber} on ${populated.shuttle?.busNumber || 'Shuttle'} (${booking.travelDate}).`,
    type: 'SYSTEM',
  });

  emitSafe(null, 'booking:changed', {
    shuttleId: booking.shuttle,
    travelDate: booking.travelDate,
    seatNumber: booking.seatNumber,
  });

  res.status(200).json({
    success: true,
    message: `Payment successful! Invoice ${booking.invoiceNumber} issued.`,
    booking: populated,
    invoice: formatInvoicePayload(populated),
  });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await populateBooking(
    SeatBooking.find({ student: req.user._id }).sort({ createdAt: -1 }).limit(50)
  );

  res.status(200).json({
    success: true,
    count: bookings.length,
    bookings,
  });
});

export const getBookingInvoice = asyncHandler(async (req, res) => {
  const booking = await populateBooking(SeatBooking.findById(req.params.id));
  if (!booking) throw new AppError('Booking not found.', 404);

  if (String(booking.student?._id || booking.student) !== String(req.user._id) && req.user.role !== 'ADMIN') {
    throw new AppError('You do not have permission to view this invoice.', 403);
  }

  if (booking.paymentStatus !== 'PAID' || !booking.invoiceNumber) {
    throw new AppError('Invoice is issued only after payment is completed.', 400);
  }

  res.status(200).json({
    success: true,
    invoice: formatInvoicePayload(booking),
  });
});

export const cancelSeatBooking = asyncHandler(async (req, res) => {
  const booking = await SeatBooking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found.', 404);

  if (String(booking.student) !== String(req.user._id) && req.user.role !== 'ADMIN') {
    throw new AppError('You do not have permission to cancel this booking.', 403);
  }

  if (booking.bookingStatus === 'CANCELLED') {
    throw new AppError('Booking is already cancelled.', 400);
  }

  booking.bookingStatus = 'CANCELLED';
  if (booking.paymentStatus === 'PAID') {
    booking.paymentStatus = 'REFUNDED';
  }
  await booking.save();

  emitSafe(null, 'booking:changed', {
    shuttleId: booking.shuttle,
    travelDate: booking.travelDate,
    seatNumber: booking.seatNumber,
  });

  res.status(200).json({
    success: true,
    message: `Seat #${booking.seatNumber} booking cancelled.`,
    booking,
  });
});

export const listAllBookings = asyncHandler(async (_req, res) => {
  const bookings = await populateBooking(
    SeatBooking.find().sort({ createdAt: -1 }).limit(100)
  );

  res.status(200).json({
    success: true,
    count: bookings.length,
    bookings,
  });
});
