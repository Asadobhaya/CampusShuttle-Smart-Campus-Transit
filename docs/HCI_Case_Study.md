# CampusShuttle — HCI & Computer Graphics Case Study

**Course:** Human-Computer Interaction & Computer Graphics (5th Semester)  
**Institution:** Institute of Space Technology (IST), Department of Computing, Islamabad, Pakistan  
**Team:** Khaksar — Maaz Muhammad (240201071), Mobeen Ali (240201029), Ali Haider (240201065), Muhammad Asad (240201027)

---

## 1. Problem Statement & Target Users
IST Islamabad is situated along Islamabad Expressway / Kahuta Road–Humak side, requiring many daily commuters to travel via Faizabad Interchange, Zero Point, Rawalpindi (Saddar / Committee Chowk), and Sihala. Currently, students lack a unified, trustworthy interface to answer six immediate questions:
1. *Where is my shuttle right now (and is it live GPS or a schedule estimate)?*
2. *When will it reach my stop?*
3. *Are seats available or is the bus already full?*
4. *Is my corridor delayed or diverted?*
5. *Where should I wait, and does the driver know students are waiting?*
6. *How do I reach the driver safely if an approved contact exists?*

**Target User Groups:**
- **IST Students:** Time-sensitive morning/afternoon commuters using mobile phones at roadside stops (360px–430px viewports, one-handed thumb interaction).
- **Shuttle Drivers:** Drivers needing high-contrast, minimal-navigation one-tap controls while stationary before departure or at stops.
- **Transport Administrators:** Office staff managing routes, stops, shuttles, schedules, driver approvals, and delay audit logs on desktop/tablet screens.

---

## 2. User Personas

### Persona 1 — Zainab Tariq (Student Commuter, BS Computer Science, 5th Semester)
- **Age & Context:** 20 years old, commutes daily from Faizabad / I-8 stop to IST Campus on a budget Android smartphone over 4G.
- **Goals:** Check within 10 seconds whether the morning shuttle has seats before leaving her hostel/house, check in at her stop, and get alerted if Islamabad Expressway has heavy congestion.
- **Pain Points:** Confusing chat messages about bus locations, tiny mobile buttons, and uncertainty about whether an arrival estimate is real GPS or a static timetable.

### Persona 2 — Tariq Mehmood (Approved Shuttle Driver, Route R1-FZ-IST)
- **Age & Context:** 38 years old, drives along Zero Point → Faizabad → Koral → IST Campus. Uses a mounted phone while parked at origin or major stops.
- **Goals:** Start and end trips reliably, update Seat Alert (`EMPTY` / `MODERATE` / `FULL`) in one tap, see how many students are waiting at upcoming stops, and report traffic delays without typing long forms.
- **Pain Points:** Complex multi-page apps, small buttons that are hard to tap quickly, and receiving calls on unapproved personal numbers.

### Persona 3 — Kamran Siddiqui (Transport Coordinator / Admin)
- **Age & Context:** 44 years old, manages fleet schedules, driver approvals, route updates, and incident logs from an office laptop.
- **Goals:** Approve pending driver accounts, assign shuttles/routes, export monthly delay logs as CSV for reporting, and run controlled demo simulations for evaluation/training.
- **Pain Points:** Hard-coded spreadsheets, out-of-sync schedules, and inability to verify coordinate accuracy.

---

## 3. Core Functional & Usability Requirements
- **Honest Mode Separation:** Visually distinguish `LIVE_GPS`, `DEMO_SIMULATION`, and `SCHEDULED` states everywhere locations or ETAs appear.
- **Speed & Touch Ergonomics:** Primary mobile actions reachable in thumb zones with `>= 48x48px` touch targets (`.cs-btn-touch`).
- **Accessibility Parity:** Every map-based feature must have a keyboard-accessible text/list alternative (`StudentMapSection.jsx`).
- **Separation of Authority:** Official driver Seat Alert updates cannot be overwritten by unverified student crowd reports.

---

## 4. Usage Scenarios & Task Flows

### Scenario A — Morning Stop Check-In & Seat Check (Student)
1. Zainab signs in on mobile (`/login`) and lands on `StudentDashboard`.
2. She views the active route (`R1-FZ-IST`), checks `EtaOverviewCards` (verifying mode badge + next stop ETA) and `SeatAlertPanel` (`MODERATE` — Driver Confirmed).
3. She taps **Check In at Stop** for Faizabad (`StopCheckInPanel`), confirming her 20-minute waiting check-in.
4. She observes the live non-negative countdown (`19m 58s`) and switches to `Schedules` or `Alerts & Inbox` if a warning banner appears.

### Scenario B — Driver Pre-Departure & Occupancy Update (Driver)
1. Tariq signs in (`/driver`), verifies his assigned shuttle (`IST-DEMO-01`) and route (`R1-FZ-IST`).
2. He toggles **Browser GPS Location Sharing** on, grants permission, and taps **Start Trip**.
3. As students board at Faizabad, he taps **FULL — No Seats** in `DriverOccupancyPanel` (`PATCH /api/shuttles/:id/occupancy`).
4. Seeing congestion near Koral, he submits a `WARNING` `TRAFFIC` alert in `DriverIncidentsPanel`.

### Scenario C — Admin Driver Approval & Delay Log Export (Admin)
1. Kamran signs in (`/admin`) and checks `AdminOverviewPanel` database-derived KPI cards.
2. Noticing `Pending Drivers: 1`, he clicks **Review** to open `AdminUsersPanel` and clicks **Approve**.
3. He opens `AdminDelayLogsPanel`, filters by `WARNING` severity, and exports `campusshuttle-delay-logs.csv`.

---

## 5. Hierarchical Task Analysis (HTA) — Student Checks Shuttle & Checks In at Stop
```
0. Plan Morning Shuttle Pickup
 ├── 1. Authenticate & Open Student Hub
 │    ├── 1.1 Open /login and enter email/password (or dev demo account)
 │    └── 1.2 Confirm session redirect to /student
 ├── 2. Inspect Corridor Status & ETA
 │    ├── 2.1 Select route pill (e.g., R1-FZ-IST)
 │    ├── 2.2 Verify tracking source badge (LIVE_GPS / DEMO SIMULATION / SCHEDULED)
 │    └── 2.3 Read next stop ETA and check active route alert banner
 ├── 3. Verify Seat Availability
 │    ├── 3.1 Open Seat Alert tab
 │    ├── 3.2 Read OccupancyGauge (official driver status + update time)
 │    └── 3.3 Optionally inspect or submit an unverified student report
 └── 4. Register Waiting Presence at Stop
      ├── 4.1 Select stop on Map or Text/List view (or Check-In tab)
      ├── 4.2 Submit 20-minute waiting check-in (blocked if one is already active)
      └── 4.3 Cancel via ConfirmDialog if commute plans change
```
*Plan 0:* Do 1 -> 2 -> 3 in order; execute 4 only if no active check-in exists and the shuttle has not already passed the stop.

---

## 6. Short GOMS Analysis (KLM-Style Comparison: Driver One-Tap Seat Alert)
**Goal:** Update shuttle occupancy from `EMPTY` to `MODERATE` on a mobile screen.
- **Traditional Multi-Page Form (Rejected Design):**
  - Navigate to menu (`P + B` ≈ 1.3s) + open shuttle edit page (`M + P + B` ≈ 2.5s) + open `<select>` dropdown (`P + B` ≈ 1.3s) + choose option (`M + P + B` ≈ 2.5s) + tap Save (`P + B` ≈ 1.3s) ≈ **8.9s**.
- **CampusShuttle One-Tap Panel (`DriverOccupancyPanel.jsx`):**
  - Mental preparation (`M` ≈ 1.2s) + Point to 48px full-width `MODERATE` button (`P` ≈ 1.1s, low Fitts ID due to large height/width) + Tap (`B` ≈ 0.2s) ≈ **2.5s** (~72% interaction time reduction and dramatically fewer errors when stationary at a stop).

---

## 7. Application of HCI Principles

### 7.1 Nielsen's 10 Usability Heuristics
1. **Visibility of System Status:** `StatusBadge` mode labels (`Live GPS`, `DEMO SIMULATION`, `Scheduled`), Socket.IO connection pill (`Live Socket Connected` / `REST Fallback`), stale warnings (>2 min), and live check-in countdowns.
2. **Match with the Real World:** Corridor/sector labels (`Faizabad`, `Kahuta Road`, `Sihala`), Morning "To IST" / Afternoon "From IST" shifts, and `Seats Available` / `Moderate` / `Full`.
3. **User Control and Freedom:** Cancel check-in anytime, pause/resume/reset/stop simulation controls, Map + List vs Text-Only switch, and skippable/revisitable Guided Tour.
4. **Consistency and Standards:** Unified Lucide SVG icon set, CSS variables in `tokens.css`, consistent card/button/badge primitives, and standardized API error extraction.
5. **Error Prevention:** `ConfirmDialog` for destructive actions (end trip, cancel check-in, delete route/stop/shuttle/alert), duplicate check-in prevention, and inline form validation.
6. **Recognition Rather Than Recall:** Route/stop dropdowns pre-populated from DB, visible Map Legend (`GuidedTourModal`), and explicit timestamps (`formatTimeAgo`).
7. **Flexibility and Efficiency:** One-tap official occupancy buttons, Quick Check-In inside map popups, shift presets, and role-based landing redirects.
8. **Aesthetic and Minimalist Design:** High-contrast `#F4F7FA` / `#FFFFFF` (and `#0D1829` / `#142338` dark) surfaces with 8px spacing rhythm and zero decorative chart spam.
9. **Error Recognition & Recovery:** `StateMessage` error/empty/stale cards with Retry actions, inline field validation, `429` cooldown messages, and REST fallback on socket loss.
10. **Help and Documentation:** First-time Guided Tour, persistent `Guide` button & Map Legend modal, "How CampusShuttle Works" section, and `/design-rationale`.

### 7.2 Shneiderman's 8 Golden Rules, Fitts's Law, Hick's Law & Gestalt
- **Shneiderman:** Strive for consistency (shared `StatusBadge` & `AppLayout`), enable shortcuts (one-tap occupancy, quick check-in), informative feedback (`react-hot-toast` + `aria-live`), dialog closure (`ConfirmDialog`), error prevention, reversal of actions (cancel check-in, pause/reset simulation), internal locus of control (manual GPS & theme toggles), reduced short-term memory load.
- **Fitts's Law:** Primary targets use `.cs-btn-touch` (`min-height: 48px; min-width: 48px`) and a bottom mobile thumb bar (`.cs-mobile-bottom-nav`).
- **Hick's Law:** Tabbed dashboards (`StudentDashboard`, `AdminDashboard`) group related actions into 5–6 focused views rather than overwhelming a single page.
- **Gestalt:** Common regions (`.cs-card` borders), proximity (8px scale), figure-ground contrast, and continuity (connected route polyline + directional arrows).

---

## 8. Visual Design, Accessibility (WCAG 2.2 AA) & Responsiveness
- **Palette & Contrast:** Midnight Navy `#142B4A`, Deep Blue `#203F64`, Teal `#087F8C`, Semantic Warning `#B86E08`, Critical `#B42332`, Success `#217A55`, and dark-theme tokens ensuring >= 4.5:1 contrast including `.btn-outline-secondary` and subtle badges.
- **Non-Color-Only Encoding:** `StatusBadge` always pairs an icon (`lucide-react`) with readable text.
- **Keyboard & Screen Reader Support:** Skip-to-content link, semantic `<header>/<nav>/<main>/<footer>`, `aria-live="polite"` announcers, Escape-dismissible dialogs, and a complete Text/List alternative for the map.
- **Responsive Design:** Tested CSS grid & flex-wrap breakpoints down to 360px mobile (`overflow-x: hidden`, `table-responsive`, mobile schedule cards).

---

## 9. Implemented Computer Graphics Techniques
1. **Animated SVG Route Drawing (`StudentMapSection.jsx`, `global.css`):** Dual-layer Leaflet polyline with `stroke-dasharray: 10 4` animated along `stroke-dashoffset` to depict corridor flow.
2. **Animated SVG Occupancy Gauge (`OccupancyGauge.jsx`):** Semi-circular SVG arc (`r=56`, circumference `πr ≈ 175.93`) with smooth `stroke-dashoffset` transitions between `EMPTY`, `MODERATE`, and `FULL`.
3. **Custom SVG Markers & Directional Bearings (`StudentMapSection.jsx`, `transitUtils.js`):** Programmatic SVG `DivIcon`s for `IST Campus`, `OSM_NOMINATIM` stops, `APPROXIMATE_DEMO` stops (dashed stroke), mid-segment direction arrows, and rotated shuttle markers (`GPS` vs `SIM`).
4. **Smooth `requestAnimationFrame` Marker Interpolation (`InterpolatedShuttleMarker.jsx`):** 950ms cubic ease-out coordinate interpolation preventing marker teleportation, automatically snapping when `prefers-reduced-motion: reduce` is active.
5. **Lazy-Loaded Corridor Canvas + Static SVG Fallback (`HeroShuttleCanvas.jsx`, `StaticHeroSvg.jsx`):** HiDPI HTML5 `<canvas>` rendering a low-poly shuttle moving along a cubic Bézier Expressway curve with orbital telemetry gridlines, Pause/Play control, and automatic `StaticHeroSvg` fallback under `prefers-reduced-motion`.
