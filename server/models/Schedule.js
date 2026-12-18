import mongoose from 'mongoose';

export const SHIFTS = ['MORNING_TO_IST', 'AFTERNOON_FROM_IST'];
export const DAYS_OF_WEEK = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

const scheduleSchema = new mongoose.Schema(
  {
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: [true, 'Route is required.'],
    },
    shuttle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shuttle',
      default: null,
    },
    shift: {
      type: String,
      enum: SHIFTS,
      required: [true, 'Shift is required.'],
    },
    departureTime: {
      type: String,
      required: [true, 'Departure time is required.'],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Departure time must use HH:mm (24h) format.'],
    },
    arrivalTime: {
      type: String,
      required: [true, 'Arrival time is required.'],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Arrival time must use HH:mm (24h) format.'],
    },
    daysOfWeek: {
      type: [String],
      enum: DAYS_OF_WEEK,
      default: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
    },
    sector: {
      type: String,
      trim: true,
      maxlength: [80, 'Sector cannot exceed 80 characters.'],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [200, 'Notes cannot exceed 200 characters.'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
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

scheduleSchema.index({ route: 1, shift: 1, departureTime: 1 });
scheduleSchema.index({ isActive: 1, shift: 1 });

export const Schedule = mongoose.model('Schedule', scheduleSchema);
