import mongoose from 'mongoose';

export const TRIP_STATUSES = ['ACTIVE', 'PAUSED', 'ENDED'];
export const TRACKING_MODES = ['LIVE_GPS', 'DEMO_SIMULATION', 'NONE'];

const tripSchema = new mongoose.Schema(
  {
    shuttle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shuttle',
      required: true,
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: true,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: TRIP_STATUSES,
      default: 'ACTIVE',
      required: true,
    },
    trackingMode: {
      type: String,
      enum: TRACKING_MODES,
      default: 'NONE',
      required: true,
    },
    isDemoSimulation: {
      type: Boolean,
      default: false,
    },
    startedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    currentPosition: {
      lat: { type: Number, min: -90, max: 90, default: null },
      lng: { type: Number, min: -180, max: 180, default: null },
      heading: { type: Number, min: 0, max: 360, default: 0 },
      speedKmh: { type: Number, min: 0, max: 150, default: 0 },
      updatedAt: { type: Date, default: null },
      source: { type: String, enum: TRACKING_MODES, default: 'NONE' },
    },
    currentStopIndex: {
      type: Number,
      min: 0,
      default: 0,
    },
    progressPercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    lastLocationUpdate: {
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

tripSchema.index({ status: 1, route: 1 });
tripSchema.index({ shuttle: 1, status: 1 });
tripSchema.index({ driver: 1, status: 1 });

export const Trip = mongoose.model('Trip', tripSchema);
