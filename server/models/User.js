import mongoose from 'mongoose';

export const ROLES = ['STUDENT', 'DRIVER', 'ADMIN'];
export const DRIVER_APPROVAL_STATUSES = ['NOT_APPLICABLE', 'PENDING', 'APPROVED', 'REJECTED'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters.'],
      maxlength: [80, 'Name cannot exceed 80 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address.'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ROLES,
      default: 'STUDENT',
      required: true,
    },
    registrationNumber: {
      type: String,
      trim: true,
      maxlength: [30, 'Registration number cannot exceed 30 characters.'],
      default: null,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [24, 'Phone number cannot exceed 24 characters.'],
      default: null,
    },
    phoneApproved: {
      type: Boolean,
      default: false,
    },
    driverApprovalStatus: {
      type: String,
      enum: DRIVER_APPROVAL_STATUSES,
      default: 'NOT_APPLICABLE',
    },
    assignedShuttle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shuttle',
      default: null,
    },
    assignedRoute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1, driverApprovalStatus: 1 });
userSchema.index({ assignedShuttle: 1 });
userSchema.index(
  { registrationNumber: 1 },
  { unique: true, partialFilterExpression: { registrationNumber: { $type: 'string' } } }
);

export const User = mongoose.model('User', userSchema);
