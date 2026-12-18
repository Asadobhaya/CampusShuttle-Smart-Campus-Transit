import mongoose from 'mongoose';

export const CHECKIN_STATES = ['WAITING', 'CANCELLED', 'EXPIRED', 'BOARDED'];
export const DEFAULT_CHECKIN_TTL_MINUTES = 20;

const stopCheckInSchema = new mongoose.Schema(
  {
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
    stop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stop',
      required: true,
    },
    state: {
      type: String,
      enum: CHECKIN_STATES,
      default: 'WAITING',
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + DEFAULT_CHECKIN_TTL_MINUTES * 60 * 1000),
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

// TTL cleanup by MongoDB; application logic still verifies expiresAt > now explicitly
stopCheckInSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
stopCheckInSchema.index({ student: 1, state: 1, expiresAt: 1 });
stopCheckInSchema.index({ route: 1, stop: 1, state: 1, expiresAt: 1 });

export const StopCheckIn = mongoose.model('StopCheckIn', stopCheckInSchema);
