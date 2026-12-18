import { User } from '../models/User.js';
import { asyncHandler } from '../utils/errors.js';

export const getDriverDirectory = asyncHandler(async (_req, res) => {
  const drivers = await User.find({
    role: 'DRIVER',
    driverApprovalStatus: 'APPROVED',
    isActive: true,
  })
    .select('name phone phoneApproved assignedShuttle assignedRoute')
    .populate('assignedShuttle', 'busNumber plateNumber serviceState occupancy occupancyUpdatedAt')
    .populate('assignedRoute', 'name code direction sector')
    .sort({ name: 1 });

  // Only expose a valid, administrator-approved phone number
  const directory = drivers.map((driver) => {
    const hasValidApprovedPhone =
      Boolean(driver.phoneApproved) &&
      typeof driver.phone === 'string' &&
      driver.phone.trim().length >= 7;

    return {
      _id: driver._id,
      name: driver.name,
      phone: hasValidApprovedPhone ? driver.phone.trim() : null,
      contactAvailable: hasValidApprovedPhone,
      shuttle: driver.assignedShuttle || null,
      route: driver.assignedRoute || null,
    };
  });

  res.status(200).json({
    success: true,
    count: directory.length,
    drivers: directory,
  });
});
