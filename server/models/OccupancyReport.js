import mongoose from 'mongoose';
import { OCCUPANCY_LEVELS } from './Shuttle.js';

const occupancyReportSchema = new mongoose.Schema(
  {
    shuttle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shuttle',
      required: true,
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reporterRole: {
      type: String,
      enum: ['DRIVER', 'STUDENT', 'ADMIN'],
      required: true,
    },
    occupancy: {
      type: String,
      enum: OCCUPANCY_LEVELS,
      required: true,
    },
    isOfficial: {
      type: Boolean,
      default: false,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [200, 'Note cannot exceed 200 characters.'],
      default: '',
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

occupancyReportSchema.index({ shuttle: 1, createdAt: -1 });
occupancyReportSchema.index({ reportedBy: 1, shuttle: 1, createdAt: -1 });

export const OccupancyReport = mongoose.model('OccupancyReport', occupancyReportSchema);
