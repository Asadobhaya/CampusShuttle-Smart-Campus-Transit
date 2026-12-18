import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const AUTH_COOKIE_NAME = 'cs_token';

export function getJwtSecret() {
  if (!env.jwtSecret) {
    throw new AppError('Authentication service is not configured (missing JWT_SECRET).', 503);
  }
  return env.jwtSecret;
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: env.jwtExpiresIn }
  );
}

export function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  };
}

function extractToken(req) {
  if (req.cookies?.[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw new AppError('Authentication required. Please sign in.', 401);
  }

  let payload;
  try {
    payload = jwt.verify(token, getJwtSecret());
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Session expired. Please sign in again.', 401);
    }
    throw new AppError('Invalid authentication token.', 401);
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    throw new AppError('Account is inactive or no longer exists.', 401);
  }

  if (user.role === 'DRIVER' && user.driverApprovalStatus !== 'APPROVED') {
    throw new AppError('Driver account is pending administrator approval.', 403);
  }

  req.user = user;
  next();
});

export const optionalAuthenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.sub);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional token for public endpoints
  }
  next();
});

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Required role: ${roles.join(' or ')}.`,
          403
        )
      );
    }
    return next();
  };
}

/**
 * Verifies that state-changing cookie-authenticated requests from browsers
 * originate from an allowed origin (CSRF mitigation alongside SameSite cookies).
 */
export function csrfOriginGuard(req, _res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) return next();

  const usesCookie = Boolean(req.cookies?.[AUTH_COOKIE_NAME]);
  if (!usesCookie) return next();

  const origin = req.headers.origin;
  if (!origin) return next();

  if (!env.allowedOrigins.includes(origin)) {
    return next(new AppError('Blocked cross-origin state-changing request.', 403));
  }

  return next();
}
