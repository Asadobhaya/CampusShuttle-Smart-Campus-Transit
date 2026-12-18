import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Stop } from '../models/Stop.js';
import { Route } from '../models/Route.js';
import { Shuttle } from '../models/Shuttle.js';
import { Schedule } from '../models/Schedule.js';
import { Alert } from '../models/Alert.js';
import { Notification } from '../models/Notification.js';
import { Trip } from '../models/Trip.js';
import { StopCheckIn } from '../models/StopCheckIn.js';
import { OccupancyReport } from '../models/OccupancyReport.js';

export function getSeedPasswords() {
  if (process.env.NODE_ENV === 'production') {
    if (
      !process.env.DEMO_SEED_STUDENT_PASSWORD ||
      !process.env.DEMO_SEED_DRIVER_PASSWORD ||
      !process.env.DEMO_SEED_ADMIN_PASSWORD
    ) {
      throw new Error(
        'In production, DEMO_SEED_STUDENT_PASSWORD, DEMO_SEED_DRIVER_PASSWORD, and DEMO_SEED_ADMIN_PASSWORD must be provided via environment variables.'
      );
    }
  }

  return {
    student: process.env.DEMO_SEED_STUDENT_PASSWORD || 'IstStudent#2025',
    driver: process.env.DEMO_SEED_DRIVER_PASSWORD || 'IstDriver#2025',
    admin: process.env.DEMO_SEED_ADMIN_PASSWORD || 'IstAdmin#2025',
  };
}

/**
 * Verified OpenStreetMap Nominatim stops + clearly marked approximate demo corridor stops.
 */
export const SEED_STOPS = [
  {
    name: 'IST Campus Main Gate (Islamabad Expressway)',
    code: 'IST-CAMPUS',
    sector: 'IST Campus',
    description: 'Institute of Space Technology campus stop along Islamabad Expressway.',
    lat: 33.519796,
    lng: 73.1761231,
    coordinateSource: 'OSM_NOMINATIM',
    coordinateSourceUrl: 'https://www.openstreetmap.org/way/998297212',
    isCampusStop: true,
  },
  {
    name: 'Faizabad Interchange',
    code: 'FAIZABAD',
    sector: 'Faizabad',
    description: 'Major Islamabad/Rawalpindi interchange on Islamabad Expressway.',
    lat: 33.6646357,
    lng: 73.0870702,
    coordinateSource: 'OSM_NOMINATIM',
    coordinateSourceUrl: 'https://www.openstreetmap.org/node/6741831186',
    isCampusStop: false,
  },
  {
    name: 'Zero Point Interchange',
    code: 'ZERO-POINT',
    sector: 'I-8 / Zero Point',
    description: 'Central Islamabad interchange near G-7 / I-8.',
    lat: 33.694332,
    lng: 73.0654376,
    coordinateSource: 'OSM_NOMINATIM',
    coordinateSourceUrl: 'https://www.openstreetmap.org/node/1425924584',
    isCampusStop: false,
  },
  {
    name: 'I-8 / Expressway Stop (Approx. Demo)',
    code: 'I8-EXPWY',
    sector: 'I-8 / Zero Point',
    description: 'Approximate demo pickup bay along Islamabad Expressway near I-8.',
    lat: 33.6712,
    lng: 73.0815,
    coordinateSource: 'APPROXIMATE_DEMO',
    coordinateSourceUrl: 'Approximate demo coordinate along Islamabad Expressway',
    isCampusStop: false,
  },
  {
    name: 'Koral Chowk (Approx. Demo)',
    code: 'KORAL',
    sector: 'Islamabad Expressway',
    description: 'Approximate demo corridor stop near Koral Interchange on Islamabad Expressway.',
    lat: 33.6065,
    lng: 73.1288,
    coordinateSource: 'APPROXIMATE_DEMO',
    coordinateSourceUrl: 'Approximate demo coordinate along Islamabad Expressway',
    isCampusStop: false,
  },
  {
    name: 'Kahuta Road / River Garden',
    code: 'KAHUTA-RD',
    sector: 'Kahuta Road',
    description: 'Kahuta Road junction near River Garden / Humak side.',
    lat: 33.5444256,
    lng: 73.1840017,
    coordinateSource: 'OSM_NOMINATIM',
    coordinateSourceUrl: 'https://www.openstreetmap.org/way/238820597',
    isCampusStop: false,
  },
  {
    name: 'Sihala Station (Kahuta Road)',
    code: 'SIHALA',
    sector: 'Sihala',
    description: 'Sihala / Kahuta Road corridor stop.',
    lat: 33.5514835,
    lng: 73.2010316,
    coordinateSource: 'OSM_NOMINATIM',
    coordinateSourceUrl: 'https://www.openstreetmap.org/node/11258115819',
    isCampusStop: false,
  },
  {
    name: 'Saddar Rawalpindi (Kamran Chowk)',
    code: 'SADDAR-RWP',
    sector: 'Rawalpindi',
    description: 'Saddar Rawalpindi pickup point.',
    lat: 33.5978846,
    lng: 73.050101,
    coordinateSource: 'OSM_NOMINATIM',
    coordinateSourceUrl: 'https://www.openstreetmap.org/way/1453832419',
    isCampusStop: false,
  },
  {
    name: 'Committee Chowk (Approx. Demo)',
    code: 'COMM-CHOWK',
    sector: 'Rawalpindi',
    description: 'Approximate demo pickup point along Murree Road / Rawalpindi corridor.',
    lat: 33.6122,
    lng: 73.0638,
    coordinateSource: 'APPROXIMATE_DEMO',
    coordinateSourceUrl: 'Approximate demo coordinate in Rawalpindi',
    isCampusStop: false,
  },
];

export async function seedDatabase({ reset = false } = {}) {
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Stop.deleteMany({}),
      Route.deleteMany({}),
      Shuttle.deleteMany({}),
      Schedule.deleteMany({}),
      Alert.deleteMany({}),
      Notification.deleteMany({}),
      Trip.deleteMany({}),
      StopCheckIn.deleteMany({}),
      OccupancyReport.deleteMany({}),
    ]);
  }

  const passwords = getSeedPasswords();

  // 1. Upsert Stops
  const stopMap = {};
  for (const s of SEED_STOPS) {
    const doc = await Stop.findOneAndUpdate(
      { code: s.code },
      { ...s, location: { type: 'Point', coordinates: [s.lng, s.lat] }, coordinateVerified: s.coordinateSource === 'OSM_NOMINATIM' },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    stopMap[s.code] = doc;
  }

  // 2. Upsert Routes (ordered stops + polyline geometry)
  const routeDefs = [
    {
      code: 'R1-FZ-IST',
      name: 'Faizabad — Expressway — IST (Morning)',
      direction: 'TO_IST',
      sector: 'Faizabad / Islamabad Expressway',
      description: 'Demo corridor connecting Zero Point, I-8, Faizabad, and Koral Chowk to IST Campus.',
      estimatedDurationMinutes: 40,
      stopCodes: [
        { code: 'ZERO-POINT', offsetMinutes: 0 },
        { code: 'I8-EXPWY', offsetMinutes: 6 },
        { code: 'FAIZABAD', offsetMinutes: 12 },
        { code: 'KORAL', offsetMinutes: 25 },
        { code: 'IST-CAMPUS', offsetMinutes: 40 },
      ],
    },
    {
      code: 'R2-RWP-IST',
      name: 'Rawalpindi Saddar — Faizabad — IST',
      direction: 'TO_IST',
      sector: 'Rawalpindi',
      description: 'Demo corridor connecting Saddar, Committee Chowk, and Faizabad to IST Campus.',
      estimatedDurationMinutes: 48,
      stopCodes: [
        { code: 'SADDAR-RWP', offsetMinutes: 0 },
        { code: 'COMM-CHOWK', offsetMinutes: 8 },
        { code: 'FAIZABAD', offsetMinutes: 18 },
        { code: 'KORAL', offsetMinutes: 32 },
        { code: 'IST-CAMPUS', offsetMinutes: 48 },
      ],
    },
    {
      code: 'R3-SIH-IST',
      name: 'Sihala — Kahuta Road — IST',
      direction: 'TO_IST',
      sector: 'Sihala / Kahuta Road',
      description: 'Demo corridor serving Sihala and Kahuta Road junction into IST Campus.',
      estimatedDurationMinutes: 22,
      stopCodes: [
        { code: 'SIHALA', offsetMinutes: 0 },
        { code: 'KAHUTA-RD', offsetMinutes: 10 },
        { code: 'IST-CAMPUS', offsetMinutes: 22 },
      ],
    },
    {
      code: 'R4-IST-FZ',
      name: 'IST — Expressway — Faizabad (Afternoon)',
      direction: 'FROM_IST',
      sector: 'Faizabad / Islamabad Expressway',
      description: 'Afternoon return demo corridor from IST Campus toward Faizabad and Zero Point.',
      estimatedDurationMinutes: 42,
      stopCodes: [
        { code: 'IST-CAMPUS', offsetMinutes: 0 },
        { code: 'KORAL', offsetMinutes: 15 },
        { code: 'FAIZABAD', offsetMinutes: 30 },
        { code: 'ZERO-POINT', offsetMinutes: 42 },
      ],
    },
  ];

  const routeMap = {};
  for (const r of routeDefs) {
    const stops = r.stopCodes.map((entry, idx) => ({
      stop: stopMap[entry.code]._id,
      sequence: idx + 1,
      offsetMinutes: entry.offsetMinutes,
    }));
    const geometry = r.stopCodes.map((entry) => [
      stopMap[entry.code].lat,
      stopMap[entry.code].lng,
    ]);

    const doc = await Route.findOneAndUpdate(
      { code: r.code },
      {
        name: r.name,
        code: r.code,
        direction: r.direction,
        sector: r.sector,
        description: r.description,
        stops,
        geometry,
        estimatedDurationMinutes: r.estimatedDurationMinutes,
        isDemoRoute: true,
        disclaimer:
          'Sample academic corridor route for CampusShuttle demonstration; not an official IST transport route.',
        isActive: true,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    routeMap[r.code] = doc;
  }

  // 3. Upsert Shuttles
  const shuttleDefs = [
    { busNumber: 'IST-DEMO-01', plateNumber: 'ICT-DEMO-101', capacity: 42, routeCode: 'R1-FZ-IST', occupancy: 'MODERATE', serviceState: 'IDLE' },
    { busNumber: 'IST-DEMO-02', plateNumber: 'ICT-DEMO-102', capacity: 40, routeCode: 'R2-RWP-IST', occupancy: 'EMPTY', serviceState: 'IDLE' },
    { busNumber: 'IST-DEMO-03', plateNumber: 'ICT-DEMO-103', capacity: 32, routeCode: 'R3-SIH-IST', occupancy: 'EMPTY', serviceState: 'IDLE' },
    { busNumber: 'IST-DEMO-04', plateNumber: 'ICT-DEMO-104', capacity: 42, routeCode: 'R4-IST-FZ', occupancy: 'EMPTY', serviceState: 'IDLE' },
  ];

  const shuttleMap = {};
  for (const sh of shuttleDefs) {
    const doc = await Shuttle.findOneAndUpdate(
      { busNumber: sh.busNumber },
      {
        busNumber: sh.busNumber,
        plateNumber: sh.plateNumber,
        capacity: sh.capacity,
        assignedRoute: routeMap[sh.routeCode]._id,
        occupancy: sh.occupancy,
        occupancySource: 'SYSTEM_DEFAULT',
        serviceState: sh.serviceState,
        isActive: true,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    shuttleMap[sh.busNumber] = doc;
  }

  // 4. Upsert Users (Pakistani sample names; no invented phone numbers!)
  const [studentHash, driverHash, adminHash] = await Promise.all([
    bcrypt.hash(passwords.student, 10),
    bcrypt.hash(passwords.driver, 10),
    bcrypt.hash(passwords.admin, 10),
  ]);

  const userDefs = [
    {
      name: 'Maaz Muhammad',
      email: 'maaz.student@ist.edu.pk',
      passwordHash: studentHash,
      role: 'STUDENT',
      registrationNumber: '240201071',
      driverApprovalStatus: 'NOT_APPLICABLE',
    },
    {
      name: 'Mobeen Ali',
      email: 'mobeen.student@ist.edu.pk',
      passwordHash: studentHash,
      role: 'STUDENT',
      registrationNumber: '240201029',
      driverApprovalStatus: 'NOT_APPLICABLE',
    },
    {
      name: 'Tariq Mehmood',
      email: 'tariq.driver@ist.edu.pk',
      passwordHash: driverHash,
      role: 'DRIVER',
      driverApprovalStatus: 'APPROVED',
      assignedShuttle: shuttleMap['IST-DEMO-01']._id,
      assignedRoute: routeMap['R1-FZ-IST']._id,
      phone: null,
      phoneApproved: false,
    },
    {
      name: 'Kamran Qureshi',
      email: 'kamran.driver@ist.edu.pk',
      passwordHash: driverHash,
      role: 'DRIVER',
      driverApprovalStatus: 'APPROVED',
      assignedShuttle: shuttleMap['IST-DEMO-02']._id,
      assignedRoute: routeMap['R2-RWP-IST']._id,
      phone: null,
      phoneApproved: false,
    },
    {
      name: 'Faisal Nadeem',
      email: 'faisal.pending@ist.edu.pk',
      passwordHash: driverHash,
      role: 'DRIVER',
      driverApprovalStatus: 'PENDING',
      phone: null,
      phoneApproved: false,
    },
    {
      name: 'IST Transport Admin (Demo)',
      email: 'transport.admin@ist.edu.pk',
      passwordHash: adminHash,
      role: 'ADMIN',
      driverApprovalStatus: 'NOT_APPLICABLE',
    },
  ];

  const userMap = {};
  for (const u of userDefs) {
    const doc = await User.findOneAndUpdate(
      { email: u.email },
      { ...u, isActive: true },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    userMap[u.email] = doc;
  }

  // Link drivers back to shuttles
  await Shuttle.findByIdAndUpdate(shuttleMap['IST-DEMO-01']._id, {
    assignedDriver: userMap['tariq.driver@ist.edu.pk']._id,
  });
  await Shuttle.findByIdAndUpdate(shuttleMap['IST-DEMO-02']._id, {
    assignedDriver: userMap['kamran.driver@ist.edu.pk']._id,
  });

  // 5. Schedules (if none exist yet)
  const existingSchedules = await Schedule.countDocuments();
  if (existingSchedules === 0) {
    await Schedule.insertMany([
      {
        route: routeMap['R1-FZ-IST']._id,
        shuttle: shuttleMap['IST-DEMO-01']._id,
        shift: 'MORNING_TO_IST',
        departureTime: '07:20',
        arrivalTime: '08:00',
        sector: 'Faizabad / Expressway',
        notes: 'Demo morning shift (sample schedule)',
      },
      {
        route: routeMap['R2-RWP-IST']._id,
        shuttle: shuttleMap['IST-DEMO-02']._id,
        shift: 'MORNING_TO_IST',
        departureTime: '07:10',
        arrivalTime: '07:58',
        sector: 'Rawalpindi',
        notes: 'Demo Rawalpindi morning shift',
      },
      {
        route: routeMap['R3-SIH-IST']._id,
        shuttle: shuttleMap['IST-DEMO-03']._id,
        shift: 'MORNING_TO_IST',
        departureTime: '07:35',
        arrivalTime: '07:57',
        sector: 'Sihala / Kahuta Road',
        notes: 'Demo Sihala morning shuttle',
      },
      {
        route: routeMap['R4-IST-FZ']._id,
        shuttle: shuttleMap['IST-DEMO-04']._id,
        shift: 'AFTERNOON_FROM_IST',
        departureTime: '15:30',
        arrivalTime: '16:12',
        sector: 'Faizabad / Expressway',
        notes: 'Demo afternoon departure from IST Gate',
      },
      {
        route: routeMap['R4-IST-FZ']._id,
        shuttle: shuttleMap['IST-DEMO-01']._id,
        shift: 'AFTERNOON_FROM_IST',
        departureTime: '16:45',
        arrivalTime: '17:27',
        sector: 'Faizabad / Expressway',
        notes: 'Demo late afternoon departure',
      },
    ]);
  }

  // 6. Example Alert & Notification (if none exist)
  const existingAlerts = await Alert.countDocuments();
  if (existingAlerts === 0) {
    const alert = await Alert.create({
      title: 'Slow traffic near Faizabad Interchange',
      message:
        'Demo sample alert: Morning traffic congestion near Faizabad loop may add 8–10 minutes to Expressway arrivals.',
      category: 'TRAFFIC',
      severity: 'WARNING',
      affectedRoute: routeMap['R1-FZ-IST']._id,
      affectedShuttle: shuttleMap['IST-DEMO-01']._id,
      reportedBy: userMap['transport.admin@ist.edu.pk']._id,
      status: 'ACTIVE',
    });

    await Notification.create({
      targetRole: 'ALL',
      targetRoute: routeMap['R1-FZ-IST']._id,
      title: '[WARNING] Slow traffic near Faizabad Interchange',
      message: alert.message,
      type: 'ALERT',
      relatedAlert: alert._id,
    });
  }

  return {
    stopsCount: Object.keys(stopMap).length,
    routesCount: Object.keys(routeMap).length,
    shuttlesCount: Object.keys(shuttleMap).length,
    credentials: [
      { role: 'STUDENT', email: 'maaz.student@ist.edu.pk', password: passwords.student },
      { role: 'STUDENT', email: 'mobeen.student@ist.edu.pk', password: passwords.student },
      { role: 'DRIVER (APPROVED)', email: 'tariq.driver@ist.edu.pk', password: passwords.driver },
      { role: 'DRIVER (APPROVED)', email: 'kamran.driver@ist.edu.pk', password: passwords.driver },
      { role: 'DRIVER (PENDING)', email: 'faisal.pending@ist.edu.pk', password: passwords.driver },
      { role: 'ADMIN', email: 'transport.admin@ist.edu.pk', password: passwords.admin },
    ],
  };
}
