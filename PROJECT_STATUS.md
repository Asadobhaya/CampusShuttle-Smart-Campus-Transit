# CampusShuttle — Project Status

**Current Phase:** 3D Platform Redesign, Interactive Map Centerpiece & Live Atlas Integration (COMPLETED)  
**Last Updated:** 2026-12-19

## Completed Work
- **Visual Direction & Design System (`client/src/styles/tokens.css`, `client/src/styles/global.css`, `client/src/siteConfig.js`):**
  - Standardized Midnight Navy (`#142B4A`), Deep Blue (`#203F64`), and Teal (`#087F8C`) tokens with Light/Dark themes, Inter typography, `48px` touch targets, and `prefers-reduced-motion` support.
  - Added brand logo (`client/public/images/logo.jpg`) as navbar/footer mark and favicon, plus 4K shuttle imagery (`hero-shuttle.jpg`, `campus-stop.jpg`).
- **Editorial 4-Section Landing Page (`client/src/pages/LandingPage.jsx`, `client/src/components/graphics/StaticHeroSvg.jsx`):**
  - Hero displays the real CampusShuttle expressway photo (`hero-shuttle.jpg`) with interactive telemetry highlight pills, `"Your Campus Commute, Without the Guesswork."`, **Explore Routes** & **Get Started** buttons, and live database route/trip counts.
  - Features, Live Map Showcase (`StudentMapSection` + `OccupancyGauge` backed by MongoDB), and Final CTA (`campus-stop.jpg`) sections with smooth sticky section rail navigation.
- **Interactive Map & Role-Based Consoles:**
  - Upgraded `StudentMapSection.jsx` and `InterpolatedShuttleMarker.jsx` with floating live telemetry & next-stop controls, floating legend (preserving OSM attribution), animated corridor polyline, and custom SVG shuttle/stop markers.
  - Added Nearest Stop geolocation (`getDistanceKm`), pinned home stop (`localStorage`), Live Corridor Stop Timeline (`EtaOverviewCards.jsx`), and fixed the infinite refresh loop in `DriverDashboard.jsx`.
  - Added user search, student registration number uniqueness validation (`server/utils/userIdentity.js`, partial unique index in `User.js`), and `DELETE /api/admin/users/:id` in `AdminUsersPanel.jsx`.
- **Atlas Connection & GitHub Sync:**
  - Configured `server/.env` and `server/config/db.js` (`serverSelectionTimeoutMS: 15000`), seeded MongoDB Atlas (`9` stops, `4` routes, `4` shuttles, demo accounts), and pushed repository to `origin/main`.

## Verified Checks (After Final Code Edit)
- `npm run lint`: **PASSED** (0 errors, 0 warnings).
- `npm run build`: **PASSED** (`vite build` completed in `18.44s`).
- `node --test server/tests/health.test.js server/tests/unitGuardsAndCsv.test.js server/tests/phase6SocketAndSim.test.js`: **PASSED** (`9/9` tests across 3 suites).
- Live API verification (`GET /api/health`, `GET /api/routes`): **PASSED** (`200 OK`, connected to MongoDB Atlas).
- Live duplicate validation (`POST /api/auth/register` duplicate email & duplicate registration number): **PASSED** (`409` field-level validation responses).

## Remaining / Unverified Scope
- `server/tests/authAndApi.test.js` (`mongodb-memory-server`) was not executed in this pass.
- Automated Playwright browser verification across `/`, `/login`, `/student`, `/driver`, and `/admin` was canceled mid-run; manual browser testing is recommended.
- Physical mobile GPS field testing, live usability test sessions (`docs/USABILITY_TEST_PLAN.md`), and cloud deployment (Vercel/Render) remain outside local scope.
