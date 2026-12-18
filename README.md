# CampusShuttle — Smart Campus & Faizabad Commute Tracker

**Institute of Space Technology (IST), Department of Computing, Islamabad — 5th Semester Project (Web Technologies + HCI & Computer Graphics)**  
**Team Khaksar:** Maaz Muhammad (`240201071`, Team Lead), Mobeen Ali (`240201029`), Ali Haider (`240201065`), Muhammad Asad (`240201027`).

> **Academic Prototype Disclaimer:** Sample routes, stops marked `APPROXIMATE_DEMO`, seeded shuttle IDs, and demo simulations are provided strictly for academic demonstration and do **not** represent official IST Islamabad transport operations.

---

## 1. Technology Stack
- **Frontend (`client/`):** React 18, Vite 6, JavaScript ES6+, Bootstrap 5 + custom CSS design tokens, React Router v6, React Context API (`ThemeContext`, `AuthContext`, `SocketContext`), Axios, Leaflet & React Leaflet (OpenStreetMap tiles), Socket.IO client, Lucide React, `react-hot-toast`, `date-fns`.
- **Backend (`server/`):** Node.js (ESM), Express.js, MongoDB + Mongoose, JWT (`jsonwebtoken`) with HTTP-only cookies + `bcryptjs`, Socket.IO, `express-validator`, Helmet, CORS, `express-rate-limit`.
- **Testing & Tooling:** `node --test`, `supertest`, `mongodb-memory-server`, ESLint, `concurrently`, Postman collection (`postman/CampusShuttle.postman_collection.json`).

---

## 2. Features by Role
- **Student (`/student`):**
  - Interactive OpenStreetMap corridor map with custom SVG stop/shuttle markers, directional arrows, smooth `requestAnimationFrame` marker interpolation, coordinate provenance badges (`OSM_NOMINATIM` vs `APPROXIMATE_DEMO`), and full **Text / List Only** keyboard alternative.
  - Honest ETA cards distinguishing `LIVE_GPS`, `DEMO SIMULATION`, and `SCHEDULED` states (never negative countdowns; stale >2 min warnings).
  - Seat Alert with animated SVG occupancy gauge (`EMPTY`, `MODERATE`, `FULL`), driver-confirmed status preserved separately from unverified student reports (`POST /api/occupancy/report`).
  - Filterable Morning "To IST" & Afternoon "From IST" schedules (desktop table + mobile cards).
  - 20-minute Stop Check-In with live countdown, duplicate prevention, and `ConfirmDialog` cancellation.
  - Approved Driver Directory (`tel:` / copy button shown strictly when `phoneApproved === true`).
  - Real-time delay alerts and personal notifications inbox with unread counts.
- **Driver (`/driver`):**
  - Assigned shuttle/route overview, Start/End trip controls, opt-in browser GPS location sharing (`navigator.geolocation.watchPosition`), one-tap official Seat Alert updates, route-scoped waiting student counts, and route incident reporting/resolution.
- **Administrator (`/admin`):**
  - Live database-derived statistics cards (`GET /api/admin/stats`).
  - Full CRUD for Routes (with ordered stop & geometry builder), Stops (with coordinate provenance), Shuttles, Schedules, and Users/Roles.
  - Pending Driver Approval queue (`APPROVED` / `REJECTED`) and explicit `phoneApproved` flag.
  - Server-side Demo Simulation Engine (`start`, `pause`, `resume`, `reset`, `stop`, `0.5x`–`4x` speed).
  - Filtered/paginated delay logs and formula-injection-safe CSV export (`GET /api/admin/delay-logs/export.csv`).
- **Public & HCI/CG:**
  - Landing page with lazy-loaded Corridor Canvas Hero + static SVG fallback, persistent Light/Dark theme toggle, first-time Guided Tour & Map Legend modal, and `/design-rationale`.

---

## 3. Windows / PowerShell Setup & Run Guide

### Prerequisites
- **Node.js** `>= 20.0.0` (verified on Node v24)
- **MongoDB** (MongoDB Atlas URI or local MongoDB Community Server)

### Step 1: Install Dependencies
```powershell
npm run install:all
```

### Step 2: Configure Environment Variables
Copy the `.env.example` templates (never commit `.env` files):
```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Edit `server/.env` and provide required values:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/campus_shuttle
JWT_SECRET=replace-with-a-random-secret-at-least-32-chars
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:5173
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
ENABLE_DEMO_AUTH=true
```

Edit `client/.env`:
```env
VITE_API_BASE_URL=/api
VITE_SOCKET_URL=http://localhost:5000
VITE_ENABLE_DEMO_PANEL=true
```
*(Set `ENABLE_DEMO_AUTH=false` and `VITE_ENABLE_DEMO_PANEL=false` in production.)*

### Step 3: Seed Sample IST Corridors & Demo Accounts
```powershell
npm run seed
# Or to wipe and re-seed cleanly:
npm run seed:reset
```

Default development demo credentials created when `DEMO_SEED_*_PASSWORD` env overrides are not set:
- **Student:** `maaz.student@ist.edu.pk` / `IstStudent#2025`
- **Student:** `mobeen.student@ist.edu.pk` / `IstStudent#2025`
- **Approved Driver:** `tariq.driver@ist.edu.pk` / `IstDriver#2025` (`IST-DEMO-01`, `R1-FZ-IST`)
- **Approved Driver:** `kamran.driver@ist.edu.pk` / `IstDriver#2025` (`IST-DEMO-02`, `R2-RWP-IST`)
- **Pending Driver (blocked until Admin approves):** `faisal.pending@ist.edu.pk` / `IstDriver#2025`
- **Admin:** `transport.admin@ist.edu.pk` / `IstAdmin#2025`

### Step 4: Run Development Servers
```powershell
npm run dev
```
- Backend API + Socket.IO: `http://localhost:5000`
- Frontend Vite app: `http://localhost:5173`

---

## 4. Available Root Scripts
- `npm run install:all`: Installs root, `client/`, and `server/` dependencies.
- `npm run dev`: Starts Express (`server/`) and Vite (`client/`) concurrently.
- `npm run seed` / `npm run seed:reset`: Seeds (or resets and seeds) MongoDB data.
- `npm run lint`: Runs ESLint across `client/`.
- `npm run build`: Builds production React bundle into `client/dist/`.
- `npm test`: Runs all backend tests (`node --test tests/*.test.js`).

---

## 5. Demo Simulation vs Real GPS Usage
- **Demo Simulation (Admin Console → Overview & Sim):** Select a shuttle, route, and speed (`0.5x`–`4x`) and click **Start Simulation**. The backend advances coordinates along route stops, updates MongoDB, and broadcasts `DEMO_SIMULATION` events over Socket.IO. Supports Pause, Resume, Reset, Speed change, and Stop.
- **Live GPS (Driver Console → Trip Dispatch):** Sign in as an approved driver, toggle **Browser GPS Location Sharing** on, grant browser geolocation permission, and click **Start Trip**. Tracking stops automatically when the trip ends or sharing is disabled.

---

## 6. Documentation & Postman Collection
- Architecture: [docs/ARCHITECTURE.md](file:///c:/Users/Malik%20Bahawal%20Shair/Desktop/CampusShuttle/docs/ARCHITECTURE.md)
- REST & Socket.IO Reference: [docs/API_REFERENCE.md](file:///c:/Users/Malik%20Bahawal%20Shair/Desktop/CampusShuttle/docs/API_REFERENCE.md)
- HCI & CG Case Study: [docs/HCI_Case_Study.md](file:///c:/Users/Malik%20Bahawal%20Shair/Desktop/CampusShuttle/docs/HCI_Case_Study.md)
- Usability Test Plan: [docs/USABILITY_TEST_PLAN.md](file:///c:/Users/Malik%20Bahawal%20Shair/Desktop/CampusShuttle/docs/USABILITY_TEST_PLAN.md)
- Presentation & Viva Notes: [docs/PRESENTATION_NOTES.md](file:///c:/Users/Malik%20Bahawal%20Shair/Desktop/CampusShuttle/docs/PRESENTATION_NOTES.md)
- Postman Collection: [postman/CampusShuttle.postman_collection.json](file:///c:/Users/Malik%20Bahawal%20Shair/Desktop/CampusShuttle/postman/CampusShuttle.postman_collection.json)

---

## 7. Deployment Notes (Vercel + Render + MongoDB Atlas)
*Note: Cloud deployment is documented below and has not been deployed or verified in a live cloud environment.*
1. **MongoDB Atlas:** Create a cluster, allow Render outbound IPs (or VPC peering), and copy the `mongodb+srv://...` URI.
2. **Backend (Render Web Service):**
   - Root directory: `server`
   - Build command: `npm install`
   - Start command: `npm start`
   - Env vars: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN=https://<your-vercel-app>.vercel.app`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none` (cross-site HTTPS cookies), `ENABLE_DEMO_AUTH=false`.
3. **Frontend (Vercel):**
   - Root directory: `client`
   - Build command: `npm run build`, Output directory: `dist`
   - Env vars: `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`, `VITE_SOCKET_URL=https://<your-render-service>.onrender.com`, `VITE_ENABLE_DEMO_PANEL=false`.
   - Ensure SPA rewrite (`/* -> /index.html`) in `vercel.json` if deep-linking routes like `/student` or `/design-rationale`.

---

## 8. Troubleshooting & Known Limitations
- **Windows `rollup` / `eslint` binary error:** If `node_modules` was copied from Linux/macOS, remove `client/node_modules` and `client/package-lock.json` and run `npm --prefix client install`.
- **`mongodb-memory-server` first test run:** `server/tests/authAndApi.test.js` downloads the MongoDB binary (~880 MB) on its first run; ensure sufficient bandwidth or configure a local MongoDB binary.
- **Known Limitations / Unverified Scope:**
  - Live MongoDB Atlas / local `mongod` connection is not pre-configured in this workspace (`server/.env` is not created by default).
  - Physical hardware GPS tracking and live participant usability test sessions (`docs/USABILITY_TEST_PLAN.md`) have not yet been executed in the field.
