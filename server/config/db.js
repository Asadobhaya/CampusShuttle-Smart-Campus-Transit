import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let lastConnectionError = null;

/**
 * Connects to MongoDB if MONGODB_URI is configured.
 * Never fabricates a connected state when configuration or connectivity is missing.
 */
export async function connectDatabase(uriOverride) {
  const uri = (uriOverride ?? env.mongodbUri)?.trim();

  if (!uri) {
    lastConnectionError = 'MONGODB_URI is not configured.';
    logger.warn('Skipping MongoDB connection: MONGODB_URI is not set.');
    return { connected: false, status: 'not_configured', error: lastConnectionError };
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
    });
    lastConnectionError = null;
    logger.info('Connected to MongoDB successfully.');
    return { connected: true, status: 'connected', error: null };
  } catch (err) {
    lastConnectionError = err.message;
    logger.error('MongoDB connection failed:', err.message);
    return { connected: false, status: 'disconnected', error: err.message };
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus() {
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const readyState = mongoose.connection.readyState;
  const configured = Boolean(env.mongodbUri || readyState === 1);

  if (!configured && readyState === 0) {
    return {
      configured: false,
      status: 'not_configured',
      error: lastConnectionError || 'MONGODB_URI is not configured.',
    };
  }

  return {
    configured: true,
    status: stateMap[readyState] || 'unknown',
    error: readyState === 1 ? null : lastConnectionError,
  };
}
