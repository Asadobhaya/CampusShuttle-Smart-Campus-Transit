import { User } from '../models/User.js';
import { AppError } from './errors.js';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Ensures email and non-empty registrationNumber are unique across User documents.
 * Throws a 409 AppError with field-level details if a duplicate is found.
 */
export async function assertUniqueUserIdentity({ email, registrationNumber, excludeUserId = null }) {
  const idFilter = excludeUserId ? { _id: { $ne: excludeUserId } } : {};

  if (email) {
    const normalizedEmail = email.trim().toLowerCase();
    const emailMatch = await User.findOne({ ...idFilter, email: normalizedEmail }).select('_id');
    if (emailMatch) {
      const msg = 'An account with this email already exists.';
      throw new AppError(msg, 409, [{ field: 'email', message: msg }]);
    }
  }

  const trimmedReg = registrationNumber?.trim();
  if (trimmedReg) {
    const regMatch = await User.findOne({
      ...idFilter,
      registrationNumber: new RegExp(`^${escapeRegex(trimmedReg)}$`, 'i'),
    }).select('_id');
    if (regMatch) {
      const msg = 'An account with this registration number already exists.';
      throw new AppError(msg, 409, [{ field: 'registrationNumber', message: msg }]);
    }
  }
}
