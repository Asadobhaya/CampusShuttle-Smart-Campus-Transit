import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AUTH_COOKIE_NAME, csrfOriginGuard, requireRole } from '../middleware/auth.js';
import { buildCsv, escapeCsvCell } from '../utils/csv.js';
import { buildTripEtas } from '../services/etaService.js';

describe('Phase 5 Unit Guards — RBAC, CSRF Origin, CSV Export & ETA Math', () => {
  it('requireRole rejects unauthenticated (401) and unauthorized roles (403)', () => {
    const adminOnly = requireRole('ADMIN');

    let errUnauth = null;
    adminOnly({}, {}, (err) => {
      errUnauth = err;
    });
    assert.equal(errUnauth.statusCode, 401);

    let errStudent = null;
    adminOnly({ user: { role: 'STUDENT' } }, {}, (err) => {
      errStudent = err;
    });
    assert.equal(errStudent.statusCode, 403);

    let errDriver = null;
    adminOnly({ user: { role: 'DRIVER' } }, {}, (err) => {
      errDriver = err;
    });
    assert.equal(errDriver.statusCode, 403);

    let errAdmin = null;
    adminOnly({ user: { role: 'ADMIN' } }, {}, (err) => {
      errAdmin = err;
    });
    assert.equal(errAdmin, undefined);
  });

  it('csrfOriginGuard blocks cross-origin cookie POST while allowing safe GET', () => {
    let errGet = null;
    csrfOriginGuard(
      {
        method: 'GET',
        cookies: { [AUTH_COOKIE_NAME]: 'token' },
        headers: { origin: 'https://evil.example' },
      },
      {},
      (err) => {
        errGet = err;
      }
    );
    assert.equal(errGet, undefined);

    let errPost = null;
    csrfOriginGuard(
      {
        method: 'POST',
        cookies: { [AUTH_COOKIE_NAME]: 'token' },
        headers: { origin: 'https://evil.example' },
      },
      {},
      (err) => {
        errPost = err;
      }
    );
    assert.equal(errPost.statusCode, 403);
  });

  it('buildCsv escapes quotes and prevents spreadsheet formula injection', () => {
    assert.equal(escapeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
    const csv = buildCsv(
      [
        { key: 'title', label: 'Title' },
        { key: 'severity', label: 'Severity' },
      ],
      [
        { title: '+Danger, "Expressway"', severity: 'CRITICAL' },
      ]
    );
    const lines = csv.split('\r\n');
    assert.equal(lines.length, 2);
    assert.equal(lines[0], '"Title","Severity"');
    assert.equal(lines[1], '"\'+Danger, ""Expressway""","CRITICAL"');
  });

  it('buildTripEtas avoids negative countdowns and flags missing/stale locations', () => {
    const sampleRoute = {
      estimatedDurationMinutes: 30,
      stops: [
        { sequence: 1, offsetMinutes: 0, stop: { _id: 's1', name: 'Origin' } },
        { sequence: 2, offsetMinutes: 15, stop: { _id: 's2', name: 'Mid' } },
        { sequence: 3, offsetMinutes: 30, stop: { _id: 's3', name: 'IST Campus' } },
      ],
    };

    const noGps = buildTripEtas(
      { trackingMode: 'NONE', progressPercent: 0, currentPosition: {} },
      sampleRoute
    );
    assert.equal(noGps.available, false);
    assert.equal(noGps.isStale, true);

    const staleTrip = buildTripEtas(
      {
        trackingMode: 'LIVE_GPS',
        isDemoSimulation: false,
        progressPercent: 80,
        currentStopIndex: 1,
        lastLocationUpdate: new Date(Date.now() - 5 * 60 * 1000),
        currentPosition: { lat: 33.55, lng: 73.15 },
      },
      sampleRoute
    );
    assert.equal(staleTrip.available, true);
    assert.equal(staleTrip.isStale, true);
    staleTrip.stops.forEach((s) => {
      assert.ok(s.etaMinutes >= 0);
    });
  });
});
