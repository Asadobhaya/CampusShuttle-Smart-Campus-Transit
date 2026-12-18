import { after, before, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { io as ioClient } from 'socket.io-client';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-at-least-32-chars';

const { createApp } = await import('../app.js');
const { createSocketServer } = await import('../sockets/socketServer.js');
const { buildSimulationWaypoints, getSimulationStatuses } = await import('../services/simulationService.js');
const { User } = await import('../models/User.js');

describe('Phase 6 — Socket.IO Auth, Room Authorization & Simulation Geometry', () => {
  let httpServer;
  let ioServer;
  let port;
  let findByIdMock;

  const studentId = new mongoose.Types.ObjectId().toString();
  const driverId = new mongoose.Types.ObjectId().toString();
  const routeA = new mongoose.Types.ObjectId().toString();
  const routeB = new mongoose.Types.ObjectId().toString();

  before(async () => {
    findByIdMock = mock.method(User, 'findById', async (id) => {
      if (String(id) === studentId) {
        return {
          _id: studentId,
          role: 'STUDENT',
          isActive: true,
          driverApprovalStatus: 'NOT_APPLICABLE',
        };
      }
      if (String(id) === driverId) {
        return {
          _id: driverId,
          role: 'DRIVER',
          isActive: true,
          driverApprovalStatus: 'APPROVED',
          assignedRoute: routeA,
        };
      }
      return null;
    });

    const app = createApp();
    httpServer = http.createServer(app);
    ioServer = createSocketServer(httpServer);
    await new Promise((resolve) => httpServer.listen(0, resolve));
    port = httpServer.address().port;
  });

  after(async () => {
    if (findByIdMock) findByIdMock.mock.restore();
    if (ioServer) ioServer.close();
    if (httpServer) httpServer.close();
  });

  it('rejects unauthenticated Socket.IO connections', async () => {
    const client = ioClient(`http://127.0.0.1:${port}`, {
      transports: ['websocket'],
      autoConnect: true,
    });

    const err = await new Promise((resolve) => {
      client.on('connect_error', (e) => resolve(e));
      client.on('connect', () => resolve(null));
    });

    client.disconnect();
    assert.ok(err);
    assert.match(err.message, /Authentication required/i);
  });

  it('enforces role and route ownership on socket room subscriptions and GPS updates', async () => {
    const studentToken = jwt.sign({ sub: studentId, role: 'STUDENT' }, process.env.JWT_SECRET);
    const driverToken = jwt.sign({ sub: driverId, role: 'DRIVER' }, process.env.JWT_SECRET);

    const studentClient = ioClient(`http://127.0.0.1:${port}`, {
      transports: ['websocket'],
      auth: { token: studentToken },
    });
    await new Promise((resolve, reject) => {
      studentClient.on('connect', resolve);
      studentClient.on('connect_error', reject);
    });

    // Student can subscribe to public route updates
    const routeAck = await new Promise((resolve) => {
      studentClient.emit('route:subscribe', { routeId: routeA }, resolve);
    });
    assert.equal(routeAck.ok, true);

    // Student cannot subscribe to driver check-in feed
    const forbiddenDriverFeed = await new Promise((resolve) => {
      studentClient.emit('driver:route:subscribe', { routeId: routeA }, resolve);
    });
    assert.equal(forbiddenDriverFeed.ok, false);
    assert.match(forbiddenDriverFeed.message, /Forbidden/i);

    // Student cannot emit driver GPS updates
    const forbiddenGps = await new Promise((resolve) => {
      studentClient.emit(
        'driver:gps:update',
        { tripId: new mongoose.Types.ObjectId().toString(), lat: 33.52, lng: 73.17 },
        resolve
      );
    });
    assert.equal(forbiddenGps.ok, false);
    assert.match(forbiddenGps.message, /Forbidden/i);

    studentClient.disconnect();

    // Driver can subscribe to own route check-in feed, but not another route's feed
    const driverClient = ioClient(`http://127.0.0.1:${port}`, {
      transports: ['websocket'],
      auth: { token: driverToken },
    });
    await new Promise((resolve, reject) => {
      driverClient.on('connect', resolve);
      driverClient.on('connect_error', reject);
    });

    const ownFeedAck = await new Promise((resolve) => {
      driverClient.emit('driver:route:subscribe', { routeId: routeA }, resolve);
    });
    assert.equal(ownFeedAck.ok, true);

    const otherFeedAck = await new Promise((resolve) => {
      driverClient.emit('driver:route:subscribe', { routeId: routeB }, resolve);
    });
    assert.equal(otherFeedAck.ok, false);
    assert.match(otherFeedAck.message, /Forbidden/i);

    driverClient.disconnect();
  });

  it('builds smooth interpolated simulation waypoints with valid bearings', () => {
    const waypoints = buildSimulationWaypoints({
      geometry: [
        [33.6646, 73.087],
        [33.6065, 73.1288],
        [33.5198, 73.1761],
      ],
      stops: [],
    });

    assert.ok(waypoints.length >= 17);
    waypoints.forEach((pt) => {
      assert.equal(typeof pt.lat, 'number');
      assert.equal(typeof pt.lng, 'number');
      assert.ok(pt.heading >= 0 && pt.heading <= 360);
    });
    assert.deepEqual(getSimulationStatuses(), []);
  });
});
