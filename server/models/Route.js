import mongoose from 'mongoose';

export const ROUTE_DIRECTIONS = ['TO_IST', 'FROM_IST', 'CIRCULAR'];

const routeStopSchema = new mongoose.Schema(
  {
    stop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stop',
      required: true,
    },
    sequence: {
      type: Number,
      required: true,
      min: 1,
    },
    offsetMinutes: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
  },
  { _id: false }
);

const routeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Route name is required.'],
      trim: true,
      maxlength: [120, 'Route name cannot exceed 120 characters.'],
    },
    code: {
      type: String,
      required: [true, 'Route code is required.'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [24, 'Route code cannot exceed 24 characters.'],
    },
    direction: {
      type: String,
      enum: ROUTE_DIRECTIONS,
      required: true,
      default: 'TO_IST',
    },
    sector: {
      type: String,
      required: [true, 'Route sector is required.'],
      trim: true,
      maxlength: [80, 'Sector cannot exceed 80 characters.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters.'],
      default: '',
    },
    stops: {
      type: [routeStopSchema],
      default: [],
    },
    geometry: {
      type: [[Number]],
      default: [],
    },
    estimatedDurationMinutes: {
      type: Number,
      required: true,
      min: [1, 'Estimated duration must be at least 1 minute.'],
      default: 40,
    },
    isDemoRoute: {
      type: Boolean,
      default: true,
    },
    disclaimer: {
      type: String,
      trim: true,
      default:
        'Sample academic corridor route for CampusShuttle demonstration; not an official IST transport route.',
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

routeSchema.index({ direction: 1, sector: 1, isActive: 1 });

export const Route = mongoose.model('Route', routeSchema);
