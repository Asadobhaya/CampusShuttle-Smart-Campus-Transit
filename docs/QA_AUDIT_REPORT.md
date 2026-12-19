# CampusShuttle — Full-System QA Audit Report

**Audit Date:** 2026-12-19  
**Scope:** Frontend (`client/`), Backend/API (`server/`), MongoDB Atlas (`campus_shuttle`), Socket.IO, Authentication/RBAC/Security, End-to-End Student/Driver/Admin workflows, and Seat Booking & Invoice Issuance.

## Test Summary

| Category | Required Report |
|---|---|
| Frontend | Static scan: `0` dummy/empty handlers, `0` `href="#"`, `0` TODO/FIXME placeholders. ESLint: `0` errors, `0` warnings. Production build: PASSED (`vite build`, `4.48s`). Browser QA: Landing, Student, Driver, and Admin consoles verified with `0` JS console errors and `0` post-login `4xx`/`5xx` API errors. |
| Backend/API | Unit & Socket suite: `12/12` passed across `4` suites (`health.test.js`, `unitGuardsAndCsv.test.js`, `phase6SocketAndSim.test.js`, `bookingAndErrorHandler.test.js`). Live security/RBAC/booking/E2E suite: initial run `12/13` passed (`1` CORS `500` bug found and fixed); re-run passed `13/13` (`0` failed). |
| Database | MongoDB Atlas connected (`campus_shuttle`). Verified unique email index on `users`, partial unique index on `seatbookings` (`shuttle`, `travelDate`, `seatNumber`), and normalized `hamza.student@ist.edu.pk` role from `'Student'` to `'STUDENT'`. All QA test records cleaned up after verification. |
| Security | Public role escalation (`ADMIN`/`DRIVER`) rejected (`403`). Unauthenticated protected routes rejected (`401`). Duplicate email/regNo rejected (`409`). Student access to admin routes blocked (`403`). Cross-driver shuttle occupancy update blocked (`403`). Cross-student invoice view blocked (`403`). Disallowed CORS origin fixed from `500` to `403`. `passwordHash` omitted from all auth responses. |
| Socket.IO | `phase6SocketAndSim.test.js` passed (`3/3`): rejects unauthenticated connections, enforces role and route ownership on room subscriptions/GPS updates, and builds smooth simulation waypoints. |
| End-to-end | Verified Landing Page, Student Console (map, nearest stop, pin home stop, seat booking, EasyPaisa sandbox payment, `INV-IST-...` invoice, schedule filter, check-in create/cancel, drivers, alerts), Driver Console (simulation trip view, occupancy toggle, waiting students, incident form), and Admin Console (overview KPIs, routes/stops, shuttles/shifts, users/approvals, bookings/invoices, alerts & CSV export). |
| Build | `npm --prefix client run lint` (`0` errors) and `npm --prefix client run build` (`✓ built in 4.48s`, `dist/assets/index-CTHt7OLK.js 822.67 kB`). |
| Remaining issues | `server/tests/authAndApi.test.js` blocked locally because `mongodb-memory-server` requires downloading an ~823 MB MongoDB binary (cancelled during audit; live Atlas suite was run instead). Physical hardware GPS testing and payment gateway integration remain outside academic demo scope. |

## Confirmed Defects Found & Fixed

### High / Security
1. **Disallowed CORS origin returned HTTP `500` instead of `403`**
   - **Location:** `server/app.js`
   - **Cause:** `cors` origin callback passed a plain `new Error(...)` with no `statusCode`, causing `errorHandler` to log a `500` error and attach a dev stack trace.
   - **Fix:** Returned `new AppError('Origin not allowed by CORS policy.', 403)`.
2. **Mongoose `CastError` and `ValidationError` fell through as HTTP `500`**
   - **Location:** `server/middleware/errorHandler.js`
   - **Fix:** Mapped `CastError` and `ValidationError` to HTTP `400` with clean field-level messages. Added regression tests in `server/tests/bookingAndErrorHandler.test.js`.

### Medium / Data Integrity & Logic
3. **Booking invoice schedule populate used wrong field (`shiftType` instead of `shift`)**
   - **Location:** `server/controllers/bookingController.js`
   - **Cause:** `Schedule` schema defines `shift`, not `shiftType`/`label`.
   - **Fix:** Updated populate projection and `formatInvoicePayload()` to return `shift` and `arrivalTime`. Increased booking/invoice reference entropy from `randomBytes(2)` to `randomBytes(3)`.
4. **Booking did not validate stop/schedule membership on the selected route**
   - **Location:** `server/controllers/bookingController.js`
   - **Fix:** Verified `boardingStopId` exists in `route.stops` and optional `scheduleId` belongs to `route._id`, returning `400` otherwise.
5. **Student role casing mismatch in MongoDB**
   - **Location:** `users` collection (`hamza.student@ist.edu.pk`)
   - **Cause:** Stored as `'Student'` instead of `'STUDENT'`, excluding the record from Admin KPI counts and role filter buttons.
   - **Fix:** Normalized role to `'STUDENT'` in MongoDB (`12` total users: `8` Students, `3` Drivers, `1` Admin).

### Low / UI & UX
6. **Top-right toast notifications overlapped navbar controls**
   - **Location:** `client/src/App.jsx`
   - **Fix:** Moved `Toaster` to `position="bottom-right"`.
7. **Shift dropdown rendered empty parentheses (`07:10 ()`)**
   - **Location:** `client/src/components/student/SeatBookingPanel.jsx`
   - **Fix:** Rendered `sc.shift.replace(/_/g, ' ')` when present.
8. **Responsive clipping at tablet widths (~785px) & duplicate `<select>` chevron guard**
   - **Location:** `client/src/components/admin/AdminFleetSchedulesPanel.jsx`, `client/src/components/admin/AdminBookingsPanel.jsx`, `client/src/styles/global.css`
   - **Fix:** Adjusted Bootstrap grid breakpoints (`col-md-4 col-lg-2`), search bar `minWidth`/`maxWidth`, and added `appearance: none` on `.form-select`.

## Remaining Limitations / Unverified Scope
- **Local in-memory MongoDB test (`server/tests/authAndApi.test.js`):** Requires `mongodb-memory-server` (~823 MB binary download). Equivalent security, RBAC, check-in, booking, and persistence assertions were executed directly against live Atlas using isolated, cleaned-up QA records.
- **Physical GPS hardware:** Browser geolocation was verified with the Nearest Stop button; live highway vehicle GPS field testing requires a mobile device traveling the route.
- **Payment gateway:** Payments are clearly labeled as an **Academic Demo Sandbox** (no real banking/Easypaisa/JazzCash API settlement).
- **Minor visual polish:** Occasional `net::ERR_ABORTED` on OpenStreetMap tiles during rapid route switching (expected Leaflet cancellation).
