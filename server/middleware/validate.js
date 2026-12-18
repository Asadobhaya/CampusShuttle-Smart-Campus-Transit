import { validationResult } from 'express-validator';
import { AppError } from '../utils/errors.js';

export function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((item) => ({
      field: item.path,
      message: item.msg,
    }));
    return next(new AppError(errors[0].message || 'Validation failed.', 400, errors));
  }
  return next();
}
