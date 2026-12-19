# CampusShuttle — Project Status

**Current Phase:** Seat Booking, Official Invoice Issuance & Full-System QA Audit (COMPLETED)  
**Last Updated:** 2026-12-19

## Completed Work
- **Student Seat Booking & Payment/Invoice System:**
  - Added `SeatBooking` Mongoose model (`server/models/SeatBooking.js`) with partial unique double-booking index, `bookingController.js`, and `/api/bookings` routes (`bookingRoutes.js`).
  - Built Student **Book Seat & Invoices** UI (`SeatBookingPanel.jsx`, `InvoiceModal.jsx`) with interactive coach seat grid, real-time Socket.IO `booking:changed` updates, Academic Demo Sandbox payment, and printable `INV-IST-...` invoices.
  - Built Admin **Bookings & Invoices** console tab (`AdminBookingsPanel.jsx`) with paid PKR totals, status filters, search, and invoice modal viewer.
- **Full-System QA Audit & Bug Fixes (`docs/QA_AUDIT_REPORT.md`):**
  - Fixed CORS rejection returning `500` instead of `403` (`server/app.js`).
  - Normalized Mongoose `CastError`/`ValidationError` to HTTP `400` (`server/middleware/errorHandler.js`) with unit regression tests (`server/tests/bookingAndErrorHandler.test.js`).
  - Fixed booking invoice schedule field (`shift` instead of `shiftType`), enforced route ownership validation on `boardingStopId` and `scheduleId`, and increased invoice reference entropy (`server/controllers/bookingController.js`).
  - Normalized `hamza.student@ist.edu.pk` role in MongoDB from `'Student'` to `'STUDENT'`.
  - Fixed toast overlap (`position="bottom-right"` in `App.jsx`), empty shift label formatting (`SeatBookingPanel.jsx`), tablet grid clipping (`AdminFleetSchedulesPanel.jsx`, `AdminBookingsPanel.jsx`), and `.form-select` `appearance: none` (`global.css`).
- **Existing Core Features Preserved:**
  - Editorial landing page with real shuttle photography, interactive Leaflet + OSM map, Nearest Stop geolocation, Pin Home Stop, schedules, stop check-ins, driver directory, alerts/notifications, simulation engine, RBAC, and CSV export.

## Verified Checks
- `npm --prefix client run lint`: **PASSED** (`0` errors, `0` warnings).
- `npm --prefix client run build`: **PASSED** (`vite build` completed in `4.48s`).
- `node --test server/tests/health.test.js server/tests/unitGuardsAndCsv.test.js server/tests/phase6SocketAndSim.test.js server/tests/bookingAndErrorHandler.test.js`: **PASSED** (`12/12` tests across `4` suites).
- Interactive browser QA across `/`, `/student`, `/driver`, and `/admin`: **PASSED** (`0` JS console errors, `0` post-login `4xx`/`5xx` API errors).
- Live security, RBAC, check-in, booking, invoice, and MongoDB index suite: executed against `http://127.0.0.1:5000/api` with full cleanup of QA test records.

## Remaining / Unverified Scope
- `server/tests/authAndApi.test.js` (`mongodb-memory-server`) requires downloading an ~823 MB binary locally; cancelled to avoid stalling the audit.
- Live hardware GPS field testing and real payment gateway integration remain outside academic demo scope.
