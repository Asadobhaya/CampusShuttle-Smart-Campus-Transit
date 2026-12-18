import mongoose from 'mongoose';

export const OCCUPANCY_LEVELS = ['EMPTY', 'MODERATE', 'FULL'];
export const OCCUPANCY_SOURCES = ['DRIVER_OFFICIAL', 'ADMIN_OFFICIAL', 'SYSTEM_DEFAULT'];
export const SERVICE_STATES = ['ACTIVE', 'IDLE', 'MAINTENANCE', 'OFFLINE'];

const shuttleSchema = new mongoose.Schema(
  {
    busNumber: {
      type: String,
      required: [true, 'Bus number is required.'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [30, 'Bus number cannot exceed 30 characters.'],
    },
    plateNumber: {
      type: String,
      required: [true, 'Plate number is required.'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [30, 'Plate number cannot exceed 30 characters.'],
    },
    capacity: {
      type: Number,
      required: true,
      min: [8, 'Capacity must be at least 8.'],
      max: [120, 'Capacity cannot exceed 120.'],
      default: 40,
    },
    assignedDriver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedRoute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
    },
    occupancy: {
      type: String,
      enum: OCCUPANCY_LEVELS,
      default: 'EMPTY',
      required: true,
    },
    occupancySource: {
      type: String,
      enum: OCCUPANCY_SOURCES,
      default: 'SYSTEM_DEFAULT',
    },
    occupancyUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    serviceState: {
      type: String,
      enum: SERVICE_STATES,
      default: 'IDLE',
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

shuttleSchema.index({ assignedDriver: 1 });
shuttleSchema.index({ assignedRoute: 1, isActive: 1 });

export const Shuttle = mongoose.model('Shuttle', shuttleSchema);
