import mongoose from 'mongoose';

export const ALERT_CATEGORIES = ['TRAFFIC', 'BREAKDOWN', 'DIVERSION', 'WEATHER', 'GENERAL'];
export const ALERT_SEVERITIES = ['INFO', 'WARNING', 'CRITICAL'];
export const ALERT_STATUSES = ['ACTIVE', 'RESOLVED'];

const alertSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Alert title is required.'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters.'],
    },
    message: {
      type: String,
      required: [true, 'Alert message is required.'],
      trim: true,
      maxlength: [600, 'Message cannot exceed 600 characters.'],
    },
    category: {
      type: String,
      enum: ALERT_CATEGORIES,
      default: 'GENERAL',
      required: true,
    },
    severity: {
      type: String,
      enum: ALERT_SEVERITIES,
      default: 'INFO',
      required: true,
    },
    affectedRoute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
    },
    affectedShuttle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shuttle',
      default: null,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ALERT_STATUSES,
      default: 'ACTIVE',
      required: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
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

alertSchema.index({ status: 1, createdAt: -1 });
alertSchema.index({ affectedRoute: 1, status: 1 });
alertSchema.index({ category: 1, severity: 1 });

export const Alert = mongoose.model('Alert', alertSchema);
