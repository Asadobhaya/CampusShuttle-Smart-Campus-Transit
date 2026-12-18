import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    targetRole: {
      type: String,
      enum: ['ALL', 'STUDENT', 'DRIVER', 'ADMIN'],
      default: 'ALL',
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    targetRoute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters.'],
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: [400, 'Message cannot exceed 400 characters.'],
    },
    type: {
      type: String,
      enum: ['ALERT', 'OCCUPANCY', 'TRIP', 'SYSTEM'],
      default: 'ALERT',
    },
    relatedAlert: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Alert',
      default: null,
    },
    readBy: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        readAt: { type: Date, default: Date.now },
      },
    ],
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

notificationSchema.index({ targetRole: 1, createdAt: -1 });
notificationSchema.index({ targetUser: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
