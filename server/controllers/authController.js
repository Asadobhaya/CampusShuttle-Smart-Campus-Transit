import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AUTH_COOKIE_NAME, getCookieOptions, signAuthToken } from '../middleware/auth.js';
import { getSeedPasswords } from '../scripts/seedData.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { assertUniqueUserIdentity } from '../utils/userIdentity.js';

function sanitizeUser(userDoc) {
  const user = userDoc.toJSON ? userDoc.toJSON() : { ...userDoc };
  delete user.passwordHash;
  delete user.__v;
  return user;
}

export const registerStudent = asyncHandler(async (req, res) => {
  // Explicitly reject any attempt to supply a privileged role on public signup
  if (req.body.role && req.body.role !== 'STUDENT') {
    throw new AppError('Public registration is restricted to STUDENT accounts only.', 403);
  }

  const normalizedEmail = req.body.email.trim().toLowerCase();
  const normalizedRegNo = req.body.registrationNumber?.trim() || null;

  await assertUniqueUserIdentity({
    email: normalizedEmail,
    registrationNumber: normalizedRegNo,
  });

  const passwordHash = await bcrypt.hash(req.body.password, 10);

  const user = await User.create({
    name: req.body.name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'STUDENT',
    registrationNumber: normalizedRegNo,
    driverApprovalStatus: 'NOT_APPLICABLE',
    isActive: true,
  });

  const token = signAuthToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());

  res.status(201).json({
    success: true,
    message: 'Student account registered successfully.',
    token,
    user: sanitizeUser(user),
  });
});

export const login = asyncHandler(async (req, res) => {
  const normalizedEmail = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail })
    .select('+passwordHash')
    .populate('assignedShuttle', 'busNumber plateNumber occupancy serviceState')
    .populate('assignedRoute', 'name code direction sector');

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const passwordValid = await bcrypt.compare(req.body.password, user.passwordHash);
  if (!passwordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Please contact transport admin.', 403);
  }

  if (user.role === 'DRIVER' && user.driverApprovalStatus !== 'APPROVED') {
    throw new AppError(
      `Driver account status is ${user.driverApprovalStatus}. Administrator approval is required.`,
      403
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAuthToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: sanitizeUser(user),
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: '/',
  });

  res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('assignedShuttle', 'busNumber plateNumber occupancy serviceState occupancyUpdatedAt')
    .populate('assignedRoute', 'name code direction sector estimatedDurationMinutes');

  if (!user) {
    throw new AppError('User account not found.', 404);
  }

  res.status(200).json({
    success: true,
    user: sanitizeUser(user),
  });
});

export const getDemoAccounts = asyncHandler(async (_req, res) => {
  if (!env.enableDemoAuth || env.isProduction) {
    throw new AppError('Demo authentication panel is disabled in this environment.', 404);
  }

  const passwords = getSeedPasswords();

  res.status(200).json({
    success: true,
    environment: env.nodeEnv,
    accounts: [
      {
        label: 'Student (Maaz Muhammad)',
        role: 'STUDENT',
        email: 'maaz.student@ist.edu.pk',
        password: passwords.student,
      },
      {
        label: 'Driver (Tariq Mehmood — Faizabad Route)',
        role: 'DRIVER',
        email: 'tariq.driver@ist.edu.pk',
        password: passwords.driver,
      },
      {
        label: 'Admin (Transport Office Demo)',
        role: 'ADMIN',
        email: 'transport.admin@ist.edu.pk',
        password: passwords.admin,
      },
    ],
  });
});
