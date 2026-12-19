import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env, validateEnv } from './config/env.js';
import { getDatabaseStatus } from './config/db.js';
import { csrfOriginGuard } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { AppError } from './utils/errors.js';

import authRoutes from './routes/authRoutes.js';
import stopRoutes from './routes/stopRoutes.js';
import routeRoutes from './routes/routeRoutes.js';
import shuttleRoutes from './routes/shuttleRoutes.js';
import occupancyRoutes from './routes/occupancyRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import tripRoutes from './routes/tripRoutes.js';
import checkInRoutes from './routes/checkInRoutes.js';
import alertRoutes from './routes/alertRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import driverRoutes from './routes/driverRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError('Origin not allowed by CORS policy.', 403));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(csrfOriginGuard);

  app.get('/api/health', (_req, res) => {
    const db = getDatabaseStatus();
    const envCheck = validateEnv();

    res.status(200).json({
      success: true,
      service: 'CampusShuttle API',
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: db,
      config: {
        valid: envCheck.valid,
        warnings: envCheck.warnings,
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/stops', stopRoutes);
  app.use('/api/routes', routeRoutes);
  app.use('/api/shuttles', shuttleRoutes);
  app.use('/api/occupancy', occupancyRoutes);
  app.use('/api/schedules', scheduleRoutes);
  app.use('/api/trips', tripRoutes);
  app.use('/api/checkins', checkInRoutes);
  app.use('/api/alerts', alertRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/drivers', driverRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/bookings', bookingRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
