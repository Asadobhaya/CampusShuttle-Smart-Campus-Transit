# CampusShuttle — REST API, Simulation & Socket.IO Reference

## 1. Authentication & Security Strategy
- **Cookie-First JWT Auth:** `POST /api/auth/login` and `POST /api/auth/register` issue an HTTP-only cookie (`cs_token`, `SameSite=Lax`, `Secure` in production) containing a signed JWT (`sub`, `role`). `Authorization: Bearer <token>` is also accepted for API tools like Postman.
- **CSRF Mitigation:** State-changing cookie-authenticated requests (`POST`, `PUT`, `PATCH`, `DELETE`) verify `Origin` against `CLIENT_ORIGIN` (`csrfOriginGuard`).
- **Role Policy:** Public `/api/auth/register` creates `STUDENT` accounts only (`403` on privileged role payload). Drivers require administrator approval (`driverApprovalStatus: 'APPROVED'`).
- **Rate Limits:** Auth routes (`30 req / 15 min` outside tests) and Seat Alert / Check-In report writes (`20 req / 5 min` outside tests).

## 2. REST Endpoints (`/api`)

| Resource | Method & Path | Access | Notes |
|---|---|---|---|
| Health | `GET /api/health` | Public | Reports service, env validation, and honest DB connection state |
| Auth | `POST /api/auth/register` | Public | Registers `STUDENT` only; hashes password with `bcryptjs` |
| Auth | `POST /api/auth/login` | Public | Issues `cs_token`; enforces `isActive` and `APPROVED` driver status |
| Auth | `POST /api/auth/logout` | Public | Clears `cs_token` cookie |
| Auth | `GET /api/auth/me` | Authenticated | Returns sanitized user + populated `assignedShuttle` & `assignedRoute` |
| Auth | `GET /api/auth/demo-accounts` | Dev/Demo Only | Returns `404` when `ENABLE_DEMO_AUTH !== true` or `NODE_ENV === 'production'` |
| Stops | `GET /api/stops`, `GET /api/stops/:id` | Public | Includes `coordinateSource` (`OSM_NOMINATIM` / `APPROXIMATE_DEMO`) & URL |
| Stops | `POST/PATCH/DELETE /api/stops` | `ADMIN` | Stop CRUD |
| Routes | `GET /api/routes`, `GET /api/routes/:id` | Public | Populated ordered stops, geometry, duration, and demo disclaimer |
| Routes | `POST/PATCH/DELETE /api/routes` | `ADMIN` | Route CRUD |
| Shuttles | `GET /api/shuttles`, `GET /api/shuttles/:id` | Public (opt. auth) | Masks unapproved driver phones |
| Shuttles | `POST/PATCH/DELETE /api/shuttles` | `ADMIN` | Shuttle CRUD + driver/route assignment sync |
| Shuttles | `PATCH /api/shuttles/:id/occupancy` | Assigned `DRIVER` / `ADMIN` | Official Seat Alert update + `OccupancyReport` + Socket emit |
| Occupancy | `GET /api/occupancy/shuttle/:shuttleId/history` | Public | Official vs unverified student report history |
| Occupancy | `POST /api/occupancy/report` | Authenticated | Student reports create `isOfficial: false` records (3-min cooldown; never overwrites shuttle) |
| Schedules | `GET /api/schedules` | Public | Filters: `shift`, `route`, `sector`, `stop`, `timeFrom`, `timeTo` |
| Schedules | `POST/PATCH/DELETE /api/schedules` | `ADMIN` | Timetable CRUD |
| Trips | `GET /api/trips`, `GET /api/trips/active` | Public | Active trips include computed `eta` (`available`, `isStale`, `nextStop`, `stops`) |
| Trips | `POST /api/trips/start` | Assigned `DRIVER` / `ADMIN` | Verifies shuttle/route assignment; drivers cannot start `DEMO_SIMULATION` |
| Trips | `POST /api/trips/:id/location` | Assigned `DRIVER` / `ADMIN` | Persists `LIVE_GPS` coordinates (rejects `DEMO_SIMULATION` trips) & emits socket event |
| Trips | `POST /api/trips/:id/end` | Assigned `DRIVER` / `ADMIN` | Ends trip, stops simulator if any, sets shuttle `IDLE`, emits `trip:ended` |
| Check-Ins | `GET /api/checkins/my` | `STUDENT` / `ADMIN` | Enforces 20-min expiry in app logic + returns history |
| Check-Ins | `POST /api/checkins` | `STUDENT` | Duplicate active check-in prevention (`409`); emits to student/driver-route/admin rooms |
| Check-Ins | `PATCH /api/checkins/:id/cancel` | Owning `STUDENT` / `ADMIN` | Cancels active check-in |
| Check-Ins | `GET /api/checkins/driver` | `DRIVER` / `ADMIN` | Route-scoped active waiting student counts |
| Alerts | `GET /api/alerts` | Public | Filters: `status`, `category`, `severity`, `route` |
| Alerts | `POST /api/alerts` | `DRIVER` (own route) / `ADMIN` | Creates `Alert` + `Notification` and emits `alert:created` |
| Alerts | `PATCH /api/alerts/:id/resolve` | Creator `DRIVER` / `ADMIN` | Marks `RESOLVED` and emits `alert:resolved` |
| Alerts | `DELETE /api/alerts/:id` | `ADMIN` | Deletes alert and emits `alert:deleted` |
| Notifications | `GET /api/notifications`, `PATCH /:id/read`, `PATCH /read-all` | Authenticated | Tracks per-user `readBy` and `unreadCount` |
| Drivers | `GET /api/drivers/directory` | Authenticated | Exposes phone only when `phoneApproved === true` |
| Admin | `GET /api/admin/stats` | `ADMIN` | Live MongoDB aggregations across all collections |
| Admin | `GET/POST/PATCH /api/admin/users`, `PATCH /api/admin/users/:id/approve-driver` | `ADMIN` | User provisioning, role/assignment edits, driver approvals |
| Admin | `GET /api/admin/delay-logs`, `GET /api/admin/delay-logs/export.csv` | `ADMIN` | Filtered/paginated logs and formula-injection-safe CSV export |
| Simulation | `GET /api/admin/simulation/status` | `ADMIN` | Returns active/paused simulation runners |
| Simulation | `POST /api/admin/simulation/start` | `ADMIN` | Starts server-side `DEMO_SIMULATION` runner (`shuttleId`, `routeId`, `speedMultiplier`) |
| Simulation | `POST /api/admin/simulation/:tripId/pause`, `resume`, `reset`, `stop` | `ADMIN` | Controls running simulation loop & MongoDB trip state |
| Simulation | `PATCH /api/admin/simulation/:tripId/speed` | `ADMIN` | Updates `speedMultiplier` (`0.5` to `8`) |

## 3. Socket.IO Events & Authorization (`server/sockets/socketServer.js`)
- **Handshake Auth:** Requires valid `cs_token` cookie or `auth.token` / `Authorization: Bearer` JWT; rejects inactive or unapproved drivers.
- **Automatic Rooms:** `user:<userId>`, `role:<ROLE>`, `fleet:public`, and `driver:route:<assignedRoute>` (for approved drivers).
- **Client → Server Events:**
  - `route:subscribe` / `route:unsubscribe` (`{ routeId }`)
  - `driver:route:subscribe` (`{ routeId }` — restricted to `ADMIN` or assigned `DRIVER`)
  - `driver:gps:update` (`{ tripId, lat, lng, heading, speedKmh }` — restricted to trip's `DRIVER` or `ADMIN`; rejects `DEMO_SIMULATION` trips)
- **Server → Client Events:**
  - `trip:started`, `trip:location:updated`, `trip:ended`
  - `occupancy:updated` (`isOfficial: true | false`)
  - `alert:created`, `alert:resolved`, `alert:deleted`
  - `checkin:created`, `checkin:cancelled` (scoped strictly to `user:<studentId>`, `driver:route:<routeId>`, `role:ADMIN`)
  - `route:changed`, `schedule:changed`, `simulation:state`
