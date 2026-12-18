import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;

  if (statusCode >= 500) {
    logger.error('Unhandled server error:', err.message);
  }

  const response = {
    success: false,
    message: statusCode >= 500 && env.isProduction
      ? 'An unexpected server error occurred.'
      : err.message || 'Request failed.',
  };

  if (err.errors && Array.isArray(err.errors)) {
    response.errors = err.errors;
  }

  if (!env.isProduction && statusCode >= 500 && err.stack) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}
