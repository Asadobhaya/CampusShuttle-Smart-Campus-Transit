# CampusShuttle — Test Plan & Acceptance Criteria

**Last Updated:** 2026-12-19

## 1. Test Commands
- **Backend fast unit, Socket.IO & regression tests:**
  `node --test server/tests/health.test.js server/tests/unitGuardsAndCsv.test.js server/tests/phase6SocketAndSim.test.js server/tests/bookingAndErrorHandler.test.js`
- **Backend full in-memory MongoDB suite (requires cached `mongodb-memory-server` binary):**
  `npm test`
- **Frontend lint & production build:**
  `npm --prefix client run lint` and `npm --prefix client run build`

## 2. Core Test Scenarios & Acceptance Criteria

| ID | Area | Scenario | Expected Result | Status |
|---|---|---|---|---|
| SEC-01 | Auth | Public signup with `role: "ADMIN"` or `"DRIVER"` | Rejected with `403` | Verified |
| SEC-02 | Auth | Duplicate email or registration number on signup | Rejected with `409` | Verified |
| SEC-03 | Auth | Unauthenticated access to `/api/admin/stats`, `/api/bookings/my`, `/api/auth/me` | Rejected with `401` | Verified |
| SEC-04 | RBAC | Student accessing `/api/admin/*` or `/api/bookings` (all) | Rejected with `403` | Verified |
| SEC-05 | Ownership | Driver updating another driver's shuttle occupancy | Rejected with `403` | Verified |
| SEC-06 | Ownership | Student viewing another student's invoice | Rejected with `403` | Verified |
| SEC-07 | Security | Disallowed CORS / CSRF origin on cookie mutation | Rejected with `403` (not `500`) | Verified (Fixed) |
| SEC-08 | Auth | Password exposure check on login/register responses | `passwordHash` is `undefined` | Verified |
| API-01 | Error Handling | Malformed MongoDB ObjectId (`CastError`) | Returns `400` JSON | Verified (Fixed) |
| BK-01 | Booking | Cross-route boarding stop or cross-route schedule | Rejected with `400` | Verified (Fixed) |
| BK-02 | Booking | Reserve available seat on shuttle/date | Returns `201`, booking code `BK-...` | Verified |
| BK-03 | Booking | Double-booking same shuttle/date/seat | Rejected with `409` | Verified |
| BK-04 | Invoice | Complete payment (EasyPaisa/JazzCash/Card/Wallet sandbox) | Returns `200`, issues `INV-IST-...`, populates `schedule.shift`, idempotent on repeat pay | Verified (Fixed) |
| CI-01 | Check-In | Create, duplicate check-in, and cancel check-in | `201`, `409`, `200` (`CANCELLED`) | Verified |
| SOCK-01 | Socket.IO | Unauthenticated socket connection | Rejected | Verified |
| SOCK-02 | Socket.IO | Unauthorized room subscription / GPS update | Rejected | Verified |
| UI-01 | Landing | Images, nav, dark/light theme, Guide modal, route previews | Render cleanly, zero console errors | Verified |
| UI-02 | Dashboards | Student, Driver, and Admin tabs & CRUD controls | Functional with no dummy buttons | Verified |
| ADM-01 | Export | Delay logs CSV export | `200` valid CSV response | Verified |
| MEM-01 | Integration | `server/tests/authAndApi.test.js` via `mongodb-memory-server` | All assertions pass offline | Blocked (823 MB binary download cancelled) |
