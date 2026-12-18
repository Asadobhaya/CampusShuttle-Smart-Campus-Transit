# CampusShuttle — Persistent Project Specification

## 1. Academic Context & Team
- **Project:** CampusShuttle — Smart Campus & Faizabad Commute Tracker
- **Institution:** Institute of Space Technology (IST), Department of Computing, Islamabad, Pakistan
- **Semester:** Fifth Semester (Web Technologies + HCI & Computer Graphics)
- **Team:** Khaksar
  - **Maaz Muhammad** (240201071, Team Lead)
  - **Mobeen Ali** (240201029)
  - **Ali Haider** (240201065)
  - **Muhammad Asad** (240201027)

## 2. Core Mission & Integrity Rules
CampusShuttle helps IST students, shuttle drivers, and transport administrators plan and communicate daily commute information (routes, stops, ETA estimates, occupancy, schedules, alerts, driver contacts, stop check-ins, trip management, and fleet/route administration).

**Non-negotiable honesty rules:**
- This is a real, working MERN application — never a static mockup, fake button, mock API, or simulated GPS misrepresented as real operational data.
- Sample routes/stops must store coordinate provenance (`coordinateSource`). Approximate coordinates must be labeled as approximate demo coordinates. Never claim seeded routes are official IST routes or that IST officially operates seeded buses.
- Real `LIVE_GPS` and `DEMO_SIMULATION` must be strictly separated and visibly labeled.

## 3. Technology Stack
- **Frontend:** HTML5, CSS3 + CSS variables, JavaScript ES6+ (no TypeScript), React + Vite, Bootstrap 5 + custom CSS (no Tailwind, no prebuilt dashboard template), React Router, React Context API, Axios centralized service layer, Leaflet & React Leaflet (OpenStreetMap tiles + attribution), Socket.IO client, Lucide React SVG icons, plus justified small additions (`react-hot-toast`, `date-fns`, `framer-motion`, optional lazy-loaded Three.js/Canvas hero).
- **Backend:** Node.js, Express.js, MongoDB + Mongoose, REST API (MVC/service structure), JWT + bcryptjs, Socket.IO, validation middleware, centralized error handling, auth & role middleware, Helmet, CORS, rate limiting, environment variables.
- **Tooling:** Root scripts (`concurrently`), Postman collection, `node --test` + `supertest` + `mongodb-memory-server` tests, deployment documentation for Vercel (frontend), Render (backend), and MongoDB Atlas.

## 4. Eight Core Functional Modules
1. **Authentication & Roles:** Public registration creates `STUDENT` only. Drivers are created/approved by admins. Admins are seeded/provisioned via trusted flow. Protected frontend routes + strict server-side role/ownership checks. HTTP-only cookie JWT (or documented secure bearer strategy), inline validation, dev-only demo-login panel (`ENABLE_DEMO_AUTH` / `VITE_ENABLE_DEMO_PANEL`).
2. **Live Route Map & ETA:** Routes, ordered named stops, shuttle positions, next stop, route progress, ETA estimates (no negative countdowns or false precision; unavailable/stale states when missing), route-selection panels, and full keyboard/text-list alternative.
3. **Seat Alert:** `EMPTY`, `MODERATE`, `FULL`. Official one-tap driver updates vs. clearly labeled unverified student reports (rate-limited, history retained, never overwriting driver-confirmed occupancy).
4. **Shift/Schedule Management:** Morning "To IST" and afternoon "From IST", filtering by route/sector/stop/time, responsive timetable/cards, and admin CRUD.
5. **Delay/Emergency Alerts:** Traffic, breakdown, diversion, weather, general; severity, affected route, expiry/resolution, incident history, unread notifications, real-time updates.
6. **Driver Directory:** Assigned shuttle, plate, route, service state, click-to-call (`tel:`) / copy link only when valid approved phone number exists.
7. **Waiting-at-Stop Check-In:** Student check-in/cancel, ~20-minute default expiry (TTL + app logic), duplicate prevention, route-limited driver visibility.
8. **Admin Fleet/Route Console:** Real DB-derived stats, CRUD for routes, stops, shuttles, assignments, schedules, users/roles, alerts; driver approval; simulation controls; delay-log filters & CSV export.

## 5. Visual Design Tokens (A4)
- Midnight navy: `#142B4A`, Deep blue: `#203F64`, Teal: `#087F8C`
- Background: `#F4F7FA`, Card background: `#FFFFFF`, Primary text: `#172B3A`, Secondary text: `#667789`, Border: `#DCE5EC`
- Warning: `#B86E08`, Critical/error: `#B42332`, Success: `#217A55`, Optional cyan accent: `#22D3EE`
- Typography: Inter + system fallback, 8px spacing scale, persistent light/dark theme respecting `prefers-color-scheme`. Non-colour-only status indicators.

## 6. Security Policy (A7)
- Public signup -> `STUDENT` only; ignore client-supplied role.
- Resource ownership & assignment verified server-side on all trip, GPS, occupancy, incident, and route actions.
- Rate limiting on auth and sensitive updates; Helmet, strict CORS, validated inputs, safe logging, no secrets committed.

## 7. HCI & Computer Graphics Requirements (A8–A10)
- Demonstrate and document all 10 Nielsen heuristics, Shneiderman's 8 Golden Rules, Fitts's Law (>=48x48px touch targets), Hick's Law, and Gestalt principles.
- First-time guided tour + in-app "How it works" / map legend.
- WCAG 2.2 AA principles: landmarks, skip link, focus management, 4.5:1 contrast, ARIA live regions, text alternatives for map, `prefers-reduced-motion`.
- CG: animated SVG route drawing, animated SVG occupancy gauge, custom SVG markers & direction arrows, smooth marker interpolation & directional rotation, restrained CSS transforms/keyframes, optional lazy-loaded 3D/canvas hero with static SVG fallback.

## 8. Database Models (A12)
- User, Route, Stop, Shuttle, Trip, Schedule, StopCheckIn, Alert (DelayLog), OccupancyReport, Notification.

## 9. Documentation & Acceptance (A13–A14)
- `README.md`, `.env.example`, `.gitignore`, `postman/CampusShuttle.postman_collection.json`, `docs/PROJECT_SPEC.md`, `docs/ARCHITECTURE.md`, `docs/API_REFERENCE.md`, `docs/HCI_Case_Study.md`, `docs/USABILITY_TEST_PLAN.md`, `docs/PRESENTATION_NOTES.md`, `PROJECT_STATUS.md`, `HANDOFF.md`.
- 8-phase execution protocol; honest reporting of all tests, builds, and unverified items.
