import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AUTH_COOKIE_NAME, getJwtSecret } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { Trip } from '../models/Trip.js';
import { buildTripEtas, computeRouteProgress } from '../services/etaService.js';
import { logger } from '../utils/logger.js';

let ioInstance = null;

function parseCookies(cookieHeader = '') {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  });
  return cookies;
}

function extractSocketToken(socket) {
  const cookies = parseCookies(socket.handshake.headers?.cookie);
  if (cookies[AUTH_COOKIE_NAME]) {
    return cookies[AUTH_COOKIE_NAME];
  }
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.trim();
  }
  const header = socket.handshake.headers?.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export function getIO() {
  return ioInstance;
}

export function emitSafe(roomOrTargets, event, payload) {
  if (!ioInstance) return;
  try {
    if (!roomOrTargets) {
      ioInstance.emit(event, payload);
      return;
    }
    const targets = Array.isArray(roomOrTargets) ? roomOrTargets : [roomOrTargets];
    let emitter = ioInstance;
    targets.forEach((room) => {
      if (room) emitter = emitter.to(room);
    });
    emitter.emit(event, payload);
  } catch (err) {
    logger.warn('Socket emit error', { event, message: err.message });
  }
}

export function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || env.allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by Socket.IO CORS policy.'));
      },
      credentials: true,
    },
  });

  // Authenticate every Socket.IO connection via JWT (cookie or bearer)
  io.use(async (socket, next) => {
    try {
      const token = extractSocketToken(socket);
      if (!token) {
        return next(new Error('Authentication required for real-time updates.'));
      }

      const payload = jwt.verify(token, getJwtSecret());
      const user = await User.findById(payload.sub);
      if (!user || !user.isActive) {
        return next(new Error('Account is inactive or unavailable.'));
      }
      if (user.role === 'DRIVER' && user.driverApprovalStatus !== 'APPROVED') {
        return next(new Error('Driver account pending administrator approval.'));
      }

      socket.user = user;
      return next();
    } catch (err) {
      return next(new Error(err.name === 'TokenExpiredError' ? 'Session expired.' : 'Invalid auth token.'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    const userId = user._id.toString();

    socket.join(`user:${userId}`);
    socket.join(`role:${user.role}`);
    socket.join('fleet:public');

    if (user.role === 'DRIVER' && user.assignedRoute) {
      socket.join(`driver:route:${user.assignedRoute.toString()}`);
    }

    socket.on('route:subscribe', (payload, ack) => {
      const routeId = payload?.routeId;
      if (!routeId || !mongoose.isValidObjectId(routeId)) {
        if (typeof ack === 'function') ack({ ok: false, message: 'Valid routeId is required.' });
        return;
      }
      socket.join(`route:${routeId}`);
      if (typeof ack === 'function') ack({ ok: true, room: `route:${routeId}` });
    });

    socket.on('route:unsubscribe', (payload, ack) => {
      const routeId = payload?.routeId;
      if (routeId && mongoose.isValidObjectId(routeId)) {
        socket.leave(`route:${routeId}`);
      }
      if (typeof ack === 'function') ack({ ok: true });
    });

    // Strict route-scoped check-in subscription for assigned drivers and admins only
    socket.on('driver:route:subscribe', (payload, ack) => {
      const routeId = payload?.routeId;
      if (!routeId || !mongoose.isValidObjectId(routeId)) {
        if (typeof ack === 'function') ack({ ok: false, message: 'Valid routeId is required.' });
        return;
      }
      if (user.role === 'STUDENT') {
        if (typeof ack === 'function') ack({ ok: false, message: 'Forbidden: Students cannot subscribe to driver check-in feeds.' });
        return;
      }
      if (user.role === 'DRIVER' && user.assignedRoute?.toString() !== routeId) {
        if (typeof ack === 'function') ack({ ok: false, message: 'Forbidden: Drivers can only subscribe to their assigned route.' });
        return;
      }
      socket.join(`driver:route:${routeId}`);
      if (typeof ack === 'function') ack({ ok: true, room: `driver:route:${routeId}` });
    });

    // Real GPS socket location update for assigned driver (or admin)
    socket.on('driver:gps:update', async (payload, ack) => {
      try {
        if (!['DRIVER', 'ADMIN'].includes(user.role)) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Forbidden: Driver or Admin role required.' });
          return;
        }
        const { tripId, lat, lng, heading, speedKmh } = payload || {};
        if (!tripId || !mongoose.isValidObjectId(tripId)) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Valid tripId is required.' });
          return;
        }
        const numLat = Number(lat);
        const numLng = Number(lng);
        if (Number.isNaN(numLat) || numLat < -90 || numLat > 90 || Number.isNaN(numLng) || numLng < -180 || numLng > 180) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Valid lat/lng coordinates are required.' });
          return;
        }

        const trip = await Trip.findById(tripId)
          .populate('shuttle', 'busNumber plateNumber occupancy occupancySource occupancyUpdatedAt serviceState capacity')
          .populate({ path: 'route', populate: { path: 'stops.stop' } })
          .populate('driver', 'name phone phoneApproved');

        if (!trip) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Trip not found.' });
          return;
        }
        if (trip.status === 'ENDED') {
          if (typeof ack === 'function') ack({ ok: false, message: 'Cannot update an ended trip.' });
          return;
        }
        if (user.role === 'DRIVER' && trip.driver?._id?.toString() !== userId) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Forbidden: You can only update your own trip.' });
          return;
        }
        if (trip.isDemoSimulation) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Cannot send LIVE_GPS updates to a DEMO_SIMULATION trip.' });
          return;
        }

        const now = new Date();
        const progress = computeRouteProgress(trip.route, numLat, numLng);

        trip.trackingMode = 'LIVE_GPS';
        trip.isDemoSimulation = false;
        trip.currentPosition = {
          lat: numLat,
          lng: numLng,
          heading: Number.isFinite(Number(heading)) ? Math.min(360, Math.max(0, Number(heading))) : 0,
          speedKmh: Number.isFinite(Number(speedKmh)) ? Math.min(150, Math.max(0, Number(speedKmh))) : 0,
          updatedAt: now,
          source: 'LIVE_GPS',
        };
        trip.currentStopIndex = progress.currentStopIndex;
        trip.progressPercent = progress.progressPercent;
        trip.lastLocationUpdate = now;

        await trip.save();

        const eta = buildTripEtas(trip, trip.route);
        const eventPayload = {
          trip: {
            ...trip.toJSON(),
            eta,
          },
          eta,
        };

        const routeIdStr = trip.route?._id?.toString();
        emitSafe([`route:${routeIdStr}`, 'fleet:public', 'role:ADMIN'], 'trip:location:updated', eventPayload);

        if (typeof ack === 'function') ack({ ok: true, ...eventPayload });
      } catch (err) {
        logger.error('driver:gps:update failed', { message: err.message });
        if (typeof ack === 'function') ack({ ok: false, message: 'Failed to process GPS update.' });
      }
    });
  });

  ioInstance = io;
  return io;
}
