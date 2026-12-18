import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Ensure test environment before importing app/env
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-at-least-32-chars';
process.env.ENABLE_DEMO_AUTH = 'true';

const { createApp } = await import('../app.js');
const { seedDatabase } = await import('../scripts/seedData.js');
const { StopCheckIn } = await import('../models/StopCheckIn.js');
const { Shuttle } = await import('../models/Shuttle.js');
const { Route } = await import('../models/Route.js');
const { User } = await import('../models/User.js');

describe('Phase 2 — Models, Auth, RBAC, Ownership & Core REST API', () => {
  let mongod;
  let app;
  let seedInfo;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    seedInfo = await seedDatabase({ reset: true });
    app = createApp();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('rejects public registration attempting ADMIN or DRIVER role escalation', async () => {
    const resAdmin = await request(app).post('/api/auth/register').send({
      name: 'Escalation Test',
      email: 'attacker.admin@ist.edu.pk',
      password: 'Password123!',
      role: 'ADMIN',
    });
    assert.equal(resAdmin.status, 403);

    const resDriver = await request(app).post('/api/auth/register').send({
      name: 'Escalation Driver',
      email: 'attacker.driver@ist.edu.pk',
      password: 'Password123!',
      role: 'DRIVER',
    });
    assert.equal(resDriver.status, 403);
  });

  it('registers a STUDENT publicly, rejects duplicate email, and validates inputs', async () => {
    const badRes = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    assert.equal(badRes.status, 400);

    const okRes = await request(app).post('/api/auth/register').send({
      name: 'Ali Haider',
      email: 'ALI.HAIDER@ist.edu.pk',
      password: 'StudentPass#2025',
      registrationNumber: '240201065',
    });
    assert.equal(okRes.status, 201);
    assert.equal(okRes.body.user.role, 'STUDENT');
    assert.equal(okRes.body.user.email, 'ali.haider@ist.edu.pk');
    assert.equal(okRes.body.user.passwordHash, undefined);
    assert.ok(okRes.headers['set-cookie']?.some((c) => c.startsWith('cs_token=')));

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Ali Haider Duplicate',
      email: 'ali.haider@ist.edu.pk',
      password: 'StudentPass#2025',
    });
    assert.equal(dupRes.status, 409);
  });

  it('blocks PENDING driver login until approved by ADMIN', async () => {
    const driverCred = seedInfo.credentials.find((c) => c.role === 'DRIVER (PENDING)');
    const pendingRes = await request(app).post('/api/auth/login').send({
      email: driverCred.email,
      password: driverCred.password,
    });
    assert.equal(pendingRes.status, 403);
    assert.match(pendingRes.body.message, /PENDING/i);

    const adminAgent = request.agent(app);
    const adminCred = seedInfo.credentials.find((c) => c.role === 'ADMIN');
    await adminAgent.post('/api/auth/login').send({
      email: adminCred.email,
      password: adminCred.password,
    });

    const pendingUser = await User.findOne({ email: driverCred.email });
    const approveRes = await adminAgent
      .patch(`/api/admin/users/${pendingUser._id}/approve-driver`)
      .send({ status: 'APPROVED' });
    assert.equal(approveRes.status, 200);

    const approvedLogin = await request(app).post('/api/auth/login').send({
      email: driverCred.email,
      password: driverCred.password,
    });
    assert.equal(approvedLogin.status, 200);
    assert.equal(approvedLogin.body.user.driverApprovalStatus, 'APPROVED');
  });

  it('denies STUDENT access to ADMIN endpoints and route mutations', async () => {
    const studentAgent = request.agent(app);
    const studentCred = seedInfo.credentials.find((c) => c.role === 'STUDENT');
    await studentAgent.post('/api/auth/login').send({
      email: studentCred.email,
      password: studentCred.password,
    });

    const statsRes = await studentAgent.get('/api/admin/stats');
    assert.equal(statsRes.status, 403);

    const createStopRes = await studentAgent.post('/api/stops').send({
      name: 'Fake Stop',
      code: 'FAKE',
      sector: 'Fake',
      lat: 33.5,
      lng: 73.1,
    });
    assert.equal(createStopRes.status, 403);
  });

  it('enforces driver assignment ownership on occupancy, trips, and check-ins', async () => {
    const driverAgent = request.agent(app);
    const driverCred = seedInfo.credentials.find((c) => c.email === 'tariq.driver@ist.edu.pk');
    const loginRes = await driverAgent.post('/api/auth/login').send({
      email: driverCred.email,
      password: driverCred.password,
    });
    assert.equal(loginRes.status, 200);

    const ownShuttle = await Shuttle.findOne({ busNumber: 'IST-DEMO-01' });
    const otherShuttle = await Shuttle.findOne({ busNumber: 'IST-DEMO-02' });
    const otherRoute = await Route.findOne({ code: 'R2-RWP-IST' });

    // Cross-shuttle occupancy update must be forbidden
    const forbiddenOcc = await driverAgent
      .patch(`/api/shuttles/${otherShuttle._id}/occupancy`)
      .send({ occupancy: 'FULL' });
    assert.equal(forbiddenOcc.status, 403);

    // Own shuttle occupancy update succeeds
    const ownOcc = await driverAgent
      .patch(`/api/shuttles/${ownShuttle._id}/occupancy`)
      .send({ occupancy: 'FULL', note: 'Bus is full leaving Faizabad' });
    assert.equal(ownOcc.status, 200);
    assert.equal(ownOcc.body.shuttle.occupancy, 'FULL');
    assert.equal(ownOcc.body.shuttle.occupancySource, 'DRIVER_OFFICIAL');

    // Cross-route check-in viewing must be forbidden
    const forbiddenCheckIns = await driverAgent.get(`/api/checkins/driver?routeId=${otherRoute._id}`);
    assert.equal(forbiddenCheckIns.status, 403);

    // Cross-shuttle trip start must be forbidden
    const forbiddenTrip = await driverAgent.post('/api/trips/start').send({
      shuttleId: otherShuttle._id.toString(),
      routeId: otherRoute._id.toString(),
    });
    assert.equal(forbiddenTrip.status, 403);

    // Driver starts own trip, sends LIVE_GPS update, then ends trip
    const startTrip = await driverAgent.post('/api/trips/start').send({
      trackingMode: 'LIVE_GPS',
    });
    assert.equal(startTrip.status, 201);
    const tripId = startTrip.body.trip._id;

    const locRes = await driverAgent.post(`/api/trips/${tripId}/location`).send({
      lat: 33.6646357,
      lng: 73.0870702,
      speedKmh: 45,
    });
    assert.equal(locRes.status, 200);
    assert.equal(locRes.body.eta.available, true);
    assert.equal(locRes.body.eta.isDemoSimulation, false);

    const endRes = await driverAgent.post(`/api/trips/${tripId}/end`);
    assert.equal(endRes.status, 200);
    assert.equal(endRes.body.trip.status, 'ENDED');
  });

  it('keeps student Seat Alert reports unverified without overwriting official shuttle occupancy', async () => {
    const studentAgent = request.agent(app);
    const studentCred = seedInfo.credentials.find((c) => c.email === 'maaz.student@ist.edu.pk');
    await studentAgent.post('/api/auth/login').send({
      email: studentCred.email,
      password: studentCred.password,
    });

    const shuttle = await Shuttle.findOne({ busNumber: 'IST-DEMO-01' });
    const previousOfficial = shuttle.occupancy;

    const reportRes = await studentAgent.post('/api/occupancy/report').send({
      shuttleId: shuttle._id.toString(),
      occupancy: previousOfficial === 'EMPTY' ? 'FULL' : 'EMPTY',
      note: 'Crowded at Koral',
    });
    assert.equal(reportRes.status, 201);
    assert.equal(reportRes.body.report.isOfficial, false);
    assert.equal(reportRes.body.officialOccupancyPreserved, true);

    const reloaded = await Shuttle.findById(shuttle._id);
    assert.equal(reloaded.occupancy, previousOfficial);
  });

  it('handles student stop check-in duplicate prevention, expiry, and cancellation', async () => {
    const studentAgent = request.agent(app);
    const studentCred = seedInfo.credentials.find((c) => c.email === 'mobeen.student@ist.edu.pk');
    await studentAgent.post('/api/auth/login').send({
      email: studentCred.email,
      password: studentCred.password,
    });

    const route = await Route.findOne({ code: 'R1-FZ-IST' }).populate('stops.stop');
    const firstStopId = route.stops[0].stop._id.toString();

    const checkInRes = await studentAgent.post('/api/checkins').send({
      routeId: route._id.toString(),
      stopId: firstStopId,
    });
    assert.equal(checkInRes.status, 201);
    const checkInId = checkInRes.body.checkIn._id;

    // Duplicate check-in rejected
    const dupRes = await studentAgent.post('/api/checkins').send({
      routeId: route._id.toString(),
      stopId: firstStopId,
    });
    assert.equal(dupRes.status, 409);

    // Cancel works
    const cancelRes = await studentAgent.patch(`/api/checkins/${checkInId}/cancel`);
    assert.equal(cancelRes.status, 200);

    // Simulate expired check-in in DB and verify app logic transitions it to EXPIRED
    const studentUser = await User.findOne({ email: studentCred.email });
    await StopCheckIn.create({
      student: studentUser._id,
      route: route._id,
      stop: firstStopId,
      state: 'WAITING',
      expiresAt: new Date(Date.now() - 60 * 1000),
    });

    const myRes = await studentAgent.get('/api/checkins/my');
    assert.equal(myRes.status, 200);
    assert.equal(myRes.body.activeCheckIn, null);
  });

  it('preserves coordinate provenance, honest driver directory, and admin CSV delay logs', async () => {
    const adminAgent = request.agent(app);
    const adminCred = seedInfo.credentials.find((c) => c.role === 'ADMIN');
    await adminAgent.post('/api/auth/login').send({
      email: adminCred.email,
      password: adminCred.password,
    });

    const stopsRes = await adminAgent.get('/api/stops');
    assert.equal(stopsRes.status, 200);
    const istStop = stopsRes.body.stops.find((s) => s.code === 'IST-CAMPUS');
    const koralStop = stopsRes.body.stops.find((s) => s.code === 'KORAL');
    assert.equal(istStop.coordinateSource, 'OSM_NOMINATIM');
    assert.equal(istStop.coordinateVerified, true);
    assert.equal(koralStop.coordinateSource, 'APPROXIMATE_DEMO');
    assert.equal(koralStop.coordinateVerified, false);

    const dirRes = await adminAgent.get('/api/drivers/directory');
    assert.equal(dirRes.status, 200);
    assert.ok(dirRes.body.drivers.length >= 2);
    assert.equal(dirRes.body.drivers[0].phone, null);
    assert.equal(dirRes.body.drivers[0].contactAvailable, false);

    const statsRes = await adminAgent.get('/api/admin/stats');
    assert.equal(statsRes.status, 200);
    assert.ok(statsRes.body.stats.totalRoutes >= 4);
    assert.ok(statsRes.body.stats.totalShuttles >= 4);

    const csvRes = await adminAgent.get('/api/admin/delay-logs/export.csv');
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.match(csvRes.text, /Alert ID/);
  });
});
