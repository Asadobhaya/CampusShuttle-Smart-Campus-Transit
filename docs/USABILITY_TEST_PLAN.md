# CampusShuttle — Usability Test Plan

**Project:** CampusShuttle — Smart Campus & Faizabad Commute Tracker  
**Team:** Khaksar (IST Islamabad, 5th Semester)  
**Status:** Ready for live user testing (no fabricated participants or results recorded)

---

## 1. Objectives
Evaluate whether IST students, shuttle drivers, and transport coordinators can complete core daily commute tasks accurately, quickly, and with clear understanding of tracking-mode honesty (`LIVE_GPS` vs `DEMO_SIMULATION` vs `SCHEDULED`) and Seat Alert authority (`Driver Confirmed` vs `Unverified Student Report`).

## 2. Participant Criteria (Target Sample: 6–9 Participants)
- **Group A — IST Students (4–5 participants):** Undergraduate/graduate students who commute via Faizabad, Expressway, Kahuta Road, or Rawalpindi corridors; tested on mobile viewport (~360px–412px) and desktop.
- **Group B — Shuttle Drivers / Role Evaluators (2 participants):** Evaluators using mobile portrait layout to test one-tap Seat Alert, trip start/end, and incident submission.
- **Group C — Transport Admin Evaluators (1–2 participants):** Evaluators on laptop/desktop testing driver approval, route/schedule CRUD, simulation control, and CSV log export.
- *Ethical Note:* All participants participate voluntarily after being briefed that CampusShuttle is an academic prototype using seeded demo corridors and simulation data.

## 3. Benchmark Tasks & Success Criteria

| Task ID | Role | Task Description | Success Criteria | Target Time |
|---|---|---|---|---|
| **T1** | Student | Sign in, select route `R1-FZ-IST`, inspect next stop ETA, and identify whether tracking is Live GPS, Demo Simulation, or Scheduled. | Correctly identifies mode and next stop ETA without misreading demo simulation as real GPS. | <= 25s |
| **T2** | Student | Switch between Map + List view and Text / List Only view, inspect coordinate provenance (`OSM_NOMINATIM` vs `APPROXIMATE_DEMO`), and locate the Campus stop. | Successfully toggles view using mouse or keyboard (`Tab`/`Enter`) and states coordinate source. | <= 30s |
| **T3** | Student | Open Seat Alert, distinguish official driver occupancy from student reports, and submit an unverified student report. | Submits report and confirms official driver occupancy remains unchanged. | <= 35s |
| **T4** | Student | Filter schedules for Afternoon "From IST" departures, then check in at a stop and cancel the active check-in via confirmation dialog. | Filters shift accurately, creates 20-minute check-in, and cancels via `ConfirmDialog`. | <= 45s |
| **T5** | Driver | Start a trip, toggle GPS readiness, update official Seat Alert to `MODERATE`, view route waiting counts, and publish a `TRAFFIC` alert. | All 4 updates persist (`200`/`201` responses) with zero console/validation errors. | <= 60s |
| **T6** | Admin | Approve a pending driver account, start & pause a `DEMO_SIMULATION` trip, and export filtered delay logs as CSV. | Driver status becomes `APPROVED`, simulation badge displays `DEMO SIMULATION`, CSV downloads cleanly. | <= 75s |
| **T7** | Any | Toggle Light/Dark theme and open the Guided Tour / Map Legend + `/design-rationale`. | Theme persists across page navigation; dialog closes cleanly via button or `Escape`. | <= 20s |

## 4. Test Procedure & Metrics
1. **Briefing (3 min):** Explain think-aloud protocol and prototype disclaimer.
2. **Guided Observation (15 min):** Moderator reads task scenarios without guiding clicks; logs task completion (`Pass` / `Pass with Hint` / `Fail`), completion time (seconds), error count, and usability observations.
3. **Post-Test Debrief (5 min):** Administer System Usability Scale (SUS, 10 items) and gather open-ended feedback on mobile reachability, contrast, and clarity.

---

## 5. Usability Test Results Log (To Be Completed After Live Testing)

*Instructions: Fill in only after conducting real participant sessions. Do not fabricate scores.*

| Session ID | Participant Role | Device / Viewport | T1 | T2 | T3 | T4 | T5 | T6 | T7 | Errors | SUS Score (0–100) | Key Observations |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P01 | | | | | | | | | | | | |
| P02 | | | | | | | | | | | | |
| P03 | | | | | | | | | | | | |
| P04 | | | | | | | | | | | | |
| P05 | | | | | | | | | | | | |
| P06 | | | | | | | | | | | | |

## 6. Post-Test Issue Triage Template

| Issue ID | Severity (Cosmetic / Minor / Major / Critical) | Heuristic Violated | Component / Route | Observed Issue | Planned Fix |
|---|---|---|---|---|---|
| *Pending* | | | | | |
