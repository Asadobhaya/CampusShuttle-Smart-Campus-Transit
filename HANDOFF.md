# CampusShuttle — Final Handoff

## Project Summary
**CampusShuttle — Smart Campus & Faizabad Commute Tracker** (Team Khaksar, IST Islamabad) is a full-stack MERN transportation platform featuring an interactive Leaflet + OpenStreetMap corridor map, Socket.IO real-time updates, Student/Driver/Admin consoles, **Student Seat Booking**, and **Payment & Printable Invoice Issuance** (`INV-IST-...`, Academic Demo Sandbox).

## Repository Map
- `client/`: React 18 + Vite + Bootstrap 5 frontend (`tokens.css`, `global.css`, `StudentDashboard.jsx`, `SeatBookingPanel.jsx`, `InvoiceModal.jsx`, `DriverDashboard.jsx`, `AdminDashboard.jsx`, `AdminBookingsPanel.jsx`, Light/Dark themes).
- `server/`: Express + Mongoose + Socket.IO backend (11 Mongoose models including `SeatBooking`, JWT HTTP-only cookies + CSRF origin guard, CORS `403` error handling, `errorHandler.js` CastError/ValidationError normalization, ETA service, Demo Simulation Engine, CSV delay logs, tests).
- `docs/`: `QA_AUDIT_REPORT.md`, `TEST_PLAN.md`, `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `API_REFERENCE.md`, `HCI_Case_Study.md`, `USABILITY_TEST_PLAN.md`, `PRESENTATION_NOTES.md`, `CampusShuttle_Project_File_Guide.pdf`.
- Root: `README.md`, `package.json`, `.gitignore`, `.env.example`, `PROJECT_STATUS.md`, `HANDOFF.md`.

## Local Run (Windows PowerShell)
1. Ensure `server/.env` has `MONGODB_URI`, `JWT_SECRET` (>= 32 chars), and `ENABLE_DEMO_AUTH=true` for development.
2. Ensure `client/.env` has `VITE_API_BASE_URL=http://localhost:5000/api` (or `/api` proxy), `VITE_SOCKET_URL=http://localhost:5000`, and `VITE_ENABLE_DEMO_PANEL=true` if demo login buttons are desired.
3. Run `npm run seed` to populate MongoDB stops, routes, shuttles, schedules, alerts, and demo accounts.
4. Run `npm run dev` and open `http://localhost:5173`.

## Default Demo Credentials (Development Seed)
- **Student:** `maaz.student@ist.edu.pk` / `IstStudent#2025`
- **Approved Driver:** `tariq.driver@ist.edu.pk` / `IstDriver#2025`
- **Admin:** `transport.admin@ist.edu.pk` / `IstAdmin#2025`

## Notes & Next Steps
- Run fast tests anytime without downloading MongoDB binaries:
  `node --test server/tests/health.test.js server/tests/unitGuardsAndCsv.test.js server/tests/phase6SocketAndSim.test.js server/tests/bookingAndErrorHandler.test.js`
- Commit and push the latest Seat Booking, Invoice, and QA fixes to GitHub (`git add . && git commit && git push origin main`) when ready.
- Real payment gateways (EasyPaisa/JazzCash APIs) and physical bus GPS hardware remain outside local academic demo scope.
