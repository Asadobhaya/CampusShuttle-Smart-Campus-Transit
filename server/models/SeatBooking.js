import mongoose from 'mongoose';

export const BOOKING_STATUSES = ['RESERVED', 'CONFIRMED', 'CANCELLED'];
export const PAYMENT_STATUSES = ['UNPAID', 'PAID', 'REFUNDED'];
export const PAYMENT_METHODS = ['EASYPAISA', 'JAZZCASH', 'CARD', 'CAMPUS_WALLET'];
export const STANDARD_SEAT_FARE_PKR = 150;

const seatBookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    invoiceNumber: {
      type: String,
      default: null,
      trim: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: true,
    },
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Schedule',
      default: null,
    },
    shuttle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shuttle',
      required: true,
    },
    boardingStop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stop',
      required: true,
    },
    travelDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Travel date must be YYYY-MM-DD.'],
    },
    seatNumber: {
      type: Number,
      required: true,
      min: [1, 'Seat number must be at least 1.'],
      max: [120, 'Seat number cannot exceed 120.'],
    },
    farePkr: {
      type: Number,
      required: true,
      default: STANDARD_SEAT_FARE_PKR,
      min: [0, 'Fare cannot be negative.'],
    },
    bookingStatus: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'RESERVED',
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'UNPAID',
    },
    paymentMethod: {
      type: String,
      enum: [...PAYMENT_METHODS, null],
      default: null,
    },
    payerAccountHint: {
      type: String,
      trim: true,
      maxlength: [30, 'Account hint cannot exceed 30 characters.'],
      default: null,
    },
    paymentTransactionRef: {
      type: String,
      trim: true,
      default: null,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    invoiceIssuedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent double-booking the same seat on the same shuttle & date while active
seatBookingSchema.index(
  { shuttle: 1, travelDate: 1, seatNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { bookingStatus: { $in: ['RESERVED', 'CONFIRMED'] } },
  }
);

seatBookingSchema.index(
  { invoiceNumber: 1 },
  { unique: true, partialFilterExpression: { invoiceNumber: { $type: 'string' } } }
);

seatBookingSchema.index({ student: 1, createdAt: -1 });

export const SeatBooking = mongoose.model('SeatBooking', seatBookingSchema);
