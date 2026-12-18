# CampusShuttle — Presentation Notes & Viva Preparation

**Institution:** Institute of Space Technology (IST), Department of Computing, Islamabad  
**Semester:** Fifth Semester  
**Team Khaksar:**
- **Maaz Muhammad (240201071, Team Lead)**
- **Mobeen Ali (240201029)**
- **Ali Haider (240201065)**
- **Muhammad Asad (240201027)**

---

## 1. Team Responsibility Split (For Dual-Course Demo)
| Team Member | Web Technologies Focus | HCI & Computer Graphics Focus |
|---|---|---|
| **Maaz Muhammad (240201071, Lead)** | System architecture, Express + MongoDB + Mongoose models, Auth/JWT/RBAC, Socket.IO rooms | Problem statement, Personas, Nielsen's 10 Heuristics, `/design-rationale` |
| **Mobeen Ali (240201029)** | Student workflows (Check-Ins, Seat Alert reports, Schedules, Driver Directory) | Fitts's Law (48px targets), Hick's Law, Usability Test Plan & HTA |
| **Ali Haider (240201065)** | Driver & Admin consoles, CRUD, driver approvals, CSV delay log export | Shneiderman's Golden Rules, WCAG 2.2 AA accessibility, Light/Dark themes |
| **Muhammad Asad (240201027)** | Leaflet integration, ETA calculation service, Demo Simulation engine | CG techniques (SVG route animation, SVG gauge, Canvas hero, marker interpolation) |

---

## 2. Five-Minute Demo Outline — Web Technologies
1. **0:00 – 0:45 (Architecture & Health):** Show `GET /api/health` reporting live DB status, and walk through the `client/` + `server/` MERN + Socket.IO structure.
2. **0:45 – 1:45 (Auth & Security):** Attempt public registration with `role: "ADMIN"` (or show test) to demonstrate server-side role rejection (`403`), sign in with HTTP-only cookie (`cs_token`), and show `ProtectedRoute` + server RBAC.
3. **1:45 – 3:00 (Admin Console & Simulation Engine):** Sign in as Admin (`transport.admin@ist.edu.pk`), show real DB stats, approve a pending driver, export filtered delay logs as CSV, and start a `DEMO_SIMULATION` trip at `2x` speed.
4. **3:00 – 4:15 (Real-Time Driver ↔ Student Sync):** Open Driver (`tariq.driver@ist.edu.pk`) and Student (`maaz.student@ist.edu.pk`) views. Update official Seat Alert to `FULL` and publish a `TRAFFIC` alert as Driver; show instant Socket.IO delivery to Student without refreshing.
5. **4:15 – 5:00 (Check-In & Persistence):** Student creates a 20-minute stop check-in (showing duplicate `409` prevention and Driver route-scoped waiting count), then cancels via `ConfirmDialog`.

---

## 3. Five-Minute Demo Outline — HCI & Computer Graphics
1. **0:00 – 0:50 (Landing & Lazy Canvas Hero):** Show `LandingPage.jsx` ("Your Campus Commute, Without the Guesswork."), Pause/Play button on `HeroShuttleCanvas.jsx`, and explain `prefers-reduced-motion` static fallback (`StaticHeroSvg.jsx`).
2. **0:50 – 1:50 (Design System & Theme):** Toggle Light/Dark theme (`ThemeContext.jsx`) across map, forms, and tables; show non-color-only `StatusBadge` labels (`LIVE_GPS`, `DEMO SIMULATION`, `Scheduled`).
3. **1:50 – 3:00 (Map CG & Accessibility Parity):** On `/student`, show animated SVG route drawing, custom rotated shuttle markers (`InterpolatedShuttleMarker.jsx`), coordinate provenance tags (`OSM_NOMINATIM` vs `APPROXIMATE_DEMO`), and switch to **Text / List Only** for keyboard/screen-reader parity.
4. **3:00 – 4:00 (SVG Gauge & Mobile Ergonomics):** Show `OccupancyGauge.jsx` SVG arc transition, resize viewport to ~360px mobile to demonstrate zero horizontal overflow and thumb-zone bottom navigation, and show 48px touch targets.
5. **4:00 – 5:00 (Guided Tour & Design Rationale):** Open the `Guide` modal (Guided Tour + Map Legend) and finish on `/design-rationale` summarizing Nielsen heuristics, HTA/GOMS, and `docs/USABILITY_TEST_PLAN.md`.

---

## 4. Likely Viva Questions & Concise Answers
- **Why JavaScript ES6+ instead of TypeScript?** Course alignment (5th-semester Web Technologies MERN outcomes) and zero compile-step overhead while keeping readable JSDoc/validation middleware.
- **Why HTTP-only cookies instead of `localStorage` for JWT?** Prevents XSS scripts from reading tokens directly from `localStorage`. Paired with `SameSite=Lax` and `csrfOriginGuard` (`Origin` header verification).
- **How do you prevent privilege escalation on signup?** `POST /api/auth/register` ignores/rejects any `role` other than `STUDENT` (`403`). Drivers require `driverApprovalStatus === 'APPROVED'` set by an `ADMIN`.
- **How does Mongoose handle Check-In expiry?** Both a MongoDB TTL index (`expiresAt`) and explicit application-level checks (`expiresAt <= now` transitioned to `EXPIRED` in `checkInController.js`), since MongoDB's background TTL monitor runs roughly every 60 seconds.
- **How is `DEMO_SIMULATION` prevented from masquerading as real GPS?** `Trip` tracks `trackingMode` (`LIVE_GPS` | `DEMO_SIMULATION` | `NONE`) and `isDemoSimulation: Boolean`. `updateTripLocation` rejects updates to simulation trips (`409`), and every UI card/marker displays a `DEMO SIMULATION` badge.
- **How do ETAs avoid false precision and negative timers?** `etaService.js` clamps `Math.max(0, ...)` minutes, flags `isStale: true` after 2 minutes without location updates, and returns `available: false` when no location exists.
- **How does smooth marker animation work without teleporting?** `InterpolatedShuttleMarker.jsx` animates `[lat, lng]` over 950ms via `requestAnimationFrame` with cubic ease-out, and immediately snaps if `prefers-reduced-motion: reduce` is enabled.
- **Give an example of Fitts's Law and Hick's Law in CampusShuttle.** Fitts's Law: 48x48px `.cs-btn-touch` buttons and bottom mobile thumb navigation. Hick's Law: Tabbed dashboards limiting choices per view plus progressive disclosure in modals.
- **How do you prevent CSV formula injection?** `server/utils/csv.js` prefixes cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote `'` before RFC-4180 quoting.
