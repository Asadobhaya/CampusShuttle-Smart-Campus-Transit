import { OccupancyReport } from '../models/OccupancyReport.js';
import { Shuttle } from '../models/Shuttle.js';
import { emitSafe } from '../sockets/socketServer.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const STUDENT_REPORT_COOLDOWN_MS = 3 * 60 * 1000;

export const getShuttleOccupancyHistory = asyncHandler(async (req, res) => {
  const { shuttleId } = req.params;
  const shuttle = await Shuttle.findById(shuttleId);
  if (!shuttle) throw new AppError('Shuttle not found.', 404);

  const reports = await OccupancyReport.find({ shuttle: shuttleId })
    .populate('reportedBy', 'name role')
    .sort({ createdAt: -1 })
    .limit(25);

  const latestOfficial = reports.find((r) => r.isOfficial) || null;
  const latestStudentReport = reports.find((r) => !r.isOfficial) || null;

  res.status(200).json({
    success: true,
    shuttle: {
      _id: shuttle._id,
      busNumber: shuttle.busNumber,
      occupancy: shuttle.occupancy,
      occupancySource: shuttle.occupancySource,
      occupancyUpdatedAt: shuttle.occupancyUpdatedAt,
    },
    latestOfficial,
    latestStudentReport,
    history: reports,
  });
});

export const submitOccupancyReport = asyncHandler(async (req, res) => {
  const { shuttleId, occupancy, note } = req.body;
  const shuttle = await Shuttle.findById(shuttleId);
  if (!shuttle) throw new AppError('Shuttle not found.', 404);

  if (req.user.role === 'DRIVER') {
    const isAssigned =
      shuttle.assignedDriver?.toString() === req.user._id.toString() ||
      req.user.assignedShuttle?.toString() === shuttle._id.toString();
    if (!isAssigned) {
      throw new AppError('Forbidden: You can only update occupancy for your assigned shuttle.', 403);
    }
  }

  if (req.user.role === 'STUDENT') {
    const cutoff = new Date(Date.now() - STUDENT_REPORT_COOLDOWN_MS);
    const recent = await OccupancyReport.findOne({
      shuttle: shuttle._id,
      reportedBy: req.user._id,
      isOfficial: false,
      createdAt: { $gte: cutoff },
    });
    if (recent) {
      throw new AppError(
        'Please wait a few minutes before submitting another Seat Alert report for this shuttle.',
        429
      );
    }

    // Student reports remain unverified crowd reports and NEVER overwrite official driver occupancy
    const studentReport = await OccupancyReport.create({
      shuttle: shuttle._id,
      route: shuttle.assignedRoute,
      reportedBy: req.user._id,
      reporterRole: 'STUDENT',
      occupancy,
      isOfficial: false,
      note: note?.trim() || 'Student unverified occupancy report',
    });

    emitSafe(
      [
        shuttle.assignedRoute ? `route:${shuttle.assignedRoute.toString()}` : null,
        'fleet:public',
        'role:ADMIN',
      ].filter(Boolean),
      'occupancy:updated',
      {
        shuttleId: shuttle._id.toString(),
        isOfficial: false,
        report: studentReport,
      }
    );

    return res.status(201).json({
      success: true,
      message: 'Unverified student Seat Alert report submitted. Official driver status was preserved.',
      report: studentReport,
      officialOccupancyPreserved: true,
    });
  }

  // DRIVER or ADMIN official update
  const source = req.user.role === 'ADMIN' ? 'ADMIN_OFFICIAL' : 'DRIVER_OFFICIAL';
  shuttle.occupancy = occupancy;
  shuttle.occupancySource = source;
  shuttle.occupancyUpdatedAt = new Date();
  await shuttle.save();

  const officialReport = await OccupancyReport.create({
    shuttle: shuttle._id,
    route: shuttle.assignedRoute,
    reportedBy: req.user._id,
    reporterRole: req.user.role,
    occupancy,
    isOfficial: true,
    note: note?.trim() || 'Official occupancy update',
  });

  emitSafe(
    [
      shuttle.assignedRoute ? `route:${shuttle.assignedRoute.toString()}` : null,
      'fleet:public',
      'role:ADMIN',
    ].filter(Boolean),
    'occupancy:updated',
    {
      shuttleId: shuttle._id.toString(),
      occupancy: shuttle.occupancy,
      occupancySource: shuttle.occupancySource,
      occupancyUpdatedAt: shuttle.occupancyUpdatedAt,
      isOfficial: true,
      report: officialReport,
    }
  );

  return res.status(201).json({
    success: true,
    message: `Official occupancy updated to ${occupancy}.`,
    report: officialReport,
    shuttle,
  });
});
