import mongoose from 'mongoose';

export const COORDINATE_SOURCES = ['OSM_NOMINATIM', 'APPROXIMATE_DEMO'];

const stopSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Stop name is required.'],
      trim: true,
      maxlength: [100, 'Stop name cannot exceed 100 characters.'],
    },
    code: {
      type: String,
      required: [true, 'Stop code is required.'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [24, 'Stop code cannot exceed 24 characters.'],
    },
    sector: {
      type: String,
      required: [true, 'Sector or corridor is required.'],
      trim: true,
      maxlength: [80, 'Sector cannot exceed 80 characters.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [240, 'Description cannot exceed 240 characters.'],
      default: '',
    },
    lat: {
      type: Number,
      required: [true, 'Latitude is required.'],
      min: [-90, 'Latitude must be >= -90.'],
      max: [90, 'Latitude must be <= 90.'],
    },
    lng: {
      type: Number,
      required: [true, 'Longitude is required.'],
      min: [-180, 'Longitude must be >= -180.'],
      max: [180, 'Longitude must be <= 180.'],
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator(coords) {
            return Array.isArray(coords) && coords.length === 2;
          },
          message: 'GeoJSON coordinates must be [lng, lat].',
        },
      },
    },
    coordinateSource: {
      type: String,
      enum: COORDINATE_SOURCES,
      required: true,
      default: 'APPROXIMATE_DEMO',
    },
    coordinateSourceUrl: {
      type: String,
      trim: true,
      default: 'Approximate demo coordinate',
    },
    coordinateVerified: {
      type: Boolean,
      default: false,
    },
    isCampusStop: {
      type: Boolean,
      default: false,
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

stopSchema.pre('validate', function syncGeoPoint(next) {
  if (typeof this.lat === 'number' && typeof this.lng === 'number') {
    this.location = {
      type: 'Point',
      coordinates: [this.lng, this.lat],
    };
  }
  this.coordinateVerified = this.coordinateSource === 'OSM_NOMINATIM';
  next();
});

stopSchema.index({ location: '2dsphere' });
stopSchema.index({ sector: 1, isActive: 1 });

export const Stop = mongoose.model('Stop', stopSchema);
