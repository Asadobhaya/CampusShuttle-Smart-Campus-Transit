# CampusShuttle — System Architecture

## 1. Overview
CampusShuttle is a full-stack MERN + Socket.IO application developed by **Team Khaksar** at the **Institute of Space Technology (IST), Islamabad** for 5th-semester *Web Technologies* and *HCI & Computer Graphics*. The codebase is separated into an ES6+ React/Vite/Bootstrap 5 frontend (`client/`) and an ESM Node.js/Express/Mongoose/Socket.IO backend (`server/`).

## 2. Implemented Repository Layout
```
CampusShuttle/
├── client/                              # React 18 + Vite + Bootstrap 5 (JavaScript ES6+)
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/                      # ConfirmDialog, LoadingSkeleton, ProtectedRoute, StateMessage, StatusBadge, GuidedTourModal
│   │   │   ├── graphics/                # HeroShuttleCanvas (lazy Canvas), StaticHeroSvg
│   │   │   ├── student/                 # EtaOverviewCards, StudentMapSection, InterpolatedShuttleMarker, OccupancyGauge, SeatAlertPanel, ScheduleSection, StopCheckInPanel, DriverDirectorySection, AlertsNotificationsPanel
│   │   │   ├── driver/                  # DriverTripControls, DriverOccupancyPanel, DriverCheckInsPanel, DriverIncidentsPanel
│   │   │   └── admin/                   # AdminOverviewPanel, AdminRoutesStopsPanel, AdminFleetSchedulesPanel, AdminUsersPanel, AdminDelayLogsPanel
│   │   ├── context/                     # ThemeContext, AuthContext, SocketContext
│   │   ├── layouts/                     # AppLayout (navbar, mobile drawer, thumb-zone bottom bar, footer, tour modal)
│   │   ├── pages/                       # LandingPage, LoginPage, RegisterPage, StudentDashboard, DriverDashboard, AdminDashboard, DesignRationalePage, NotFoundPage
│   │   ├── services/                    # api.js (Axios + 401 expiry handler), authService, transitService, adminService
│   │   ├── styles/                      # tokens.css (light/dark CSS variables), global.css
│   │   └── utils/                       # transitUtils.js (date-fns formatting, bearings, non-negative countdowns)
│   ├── .env.example
│   ├── eslint.config.js
│   ├── vite.config.js
│   └── package.json
├── server/                              # Node.js + Express + Mongoose + Socket.IO (ESM JS)
│   ├── config/                          # env.js, db.js
│   ├── controllers/                     # auth, stop, route, shuttle, occupancy, schedule, trip, checkIn, alert, notification, driver, admin, simulation
│   ├── middleware/                      # auth (JWT cookie/bearer, requireRole, csrfOriginGuard), validate, rateLimit, errorHandler
│   ├── models/                          # User, Stop, Route, Shuttle, Trip, Schedule, StopCheckIn, Alert, OccupancyReport, Notification
│   ├── routes/                          # /api/* Express routers
│   ├── scripts/                         # seed.js, seedData.js (OSM Nominatim + approx. demo stops)
│   ├── services/                        # etaService.js, simulationService.js
│   ├── sockets/                         # socketServer.js (authenticated rooms & driver:gps:update)
│   ├── tests/                           # health.test.js, unitGuardsAndCsv.test.js, phase6SocketAndSim.test.js, authAndApi.test.js
│   ├── utils/                           # csv.js, errors.js, logger.js
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── docs/                                # PROJECT_SPEC, ARCHITECTURE, API_REFERENCE, HCI_Case_Study, USABILITY_TEST_PLAN, PRESENTATION_NOTES
├── postman/                             # CampusShuttle.postman_collection.json
├── .env.example
├── .gitignore
├── package.json                         # Root scripts (concurrently)
├── README.md
├── PROJECT_STATUS.md
└── HANDOFF.md
```

## 3. Security & Authorization Flow
1. **Authentication:** `POST /api/auth/login` and `/api/auth/register` set an HTTP-only JWT cookie (`cs_token`, `SameSite=Lax`, `Secure` in production). Tokens are never stored in browser `localStorage`. Bearer headers are also accepted for Postman/API tooling.
2. **CSRF Protection:** `csrfOriginGuard` verifies the `Origin` header on cookie-authenticated state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) against `CLIENT_ORIGIN`.
3. **Role Enforcement:**
   - Public `/api/auth/register` creates `STUDENT` accounts only and returns `403` if a privileged role is sent.
   - `DRIVER` accounts require `driverApprovalStatus === 'APPROVED'` (enforced at login, `authenticate`, and Socket.IO handshake).
   - Resource ownership is checked server-side on trips, live GPS updates, official occupancy, check-ins, and route alerts.
4. **Rate Limiting & Headers:** `helmet()`, strict CORS allowlist, `express-validator`, and `express-rate-limit` (`authRateLimiter` and `reportRateLimiter`).

## 4. Real-Time & Simulation Architecture
- **Live GPS Mode (`LIVE_GPS`):** Authenticated assigned drivers opt into `navigator.geolocation.watchPosition` (throttled ~4s) during an active non-simulation trip. Updates persist to `Trip` in MongoDB, recompute `etaService` stop ETAs, and broadcast `trip:location:updated`.
- **Demo Simulation Mode (`DEMO_SIMULATION`):** Admin-controlled `simulationService.js` expands route geometry into interpolated waypoints, persists step progress to MongoDB on an interval, prevents duplicate runners per shuttle, and broadcasts `trip:location:updated` + `simulation:state` tagged `isDemoSimulation: true`.
- **Frontend Interpolation & Fallback:** `InterpolatedShuttleMarker.jsx` uses `requestAnimationFrame` cubic ease-out movement (snapping under `prefers-reduced-motion`). When Socket.IO disconnects, `SocketContext` surfaces status and dashboards continue functioning over REST.
