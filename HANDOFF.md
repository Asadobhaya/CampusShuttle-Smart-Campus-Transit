# CampusShuttle — Final Handoff

## Project Summary
All 8 development phases of **CampusShuttle — Smart Campus & Faizabad Commute Tracker** (Team Khaksar, IST Islamabad) are implemented in `client/` and `server/`, with complete technical, API, HCI/CG, usability, and presentation documentation.

## Repository Map
- `client/`: React 18 + Vite + Bootstrap 5 frontend (ES6+, CSS tokens, Light/Dark themes, Leaflet + React Leaflet, Socket.IO client, Lucide React, lazy Canvas hero + SVG graphics, Student/Driver/Admin dashboards, `/design-rationale`).
- `server/`: Express + Mongoose + Socket.IO backend (10 Mongoose models, JWT HTTP-only cookie + CSRF origin guard, RBAC & ownership checks, ETA service, Demo Simulation Engine, CSV delay logs, seed script, automated tests).
- `docs/`: `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `API_REFERENCE.md`, `HCI_Case_Study.md`, `USABILITY_TEST_PLAN.md`, `PRESENTATION_NOTES.md`.
- `postman/`: `CampusShuttle.postman_collection.json`.
- Root: `README.md`, `package.json`, `.gitignore`, `.env.example`, `PROJECT_STATUS.md`, `HANDOFF.md`.

## First-Time Local Run (Windows PowerShell)
1. Copy `server\.env.example` to `server\.env` and set `MONGODB_URI` (MongoDB Atlas or local `mongod`) and `JWT_SECRET` (>= 32 chars). Set `ENABLE_DEMO_AUTH=true` for development.
2. Copy `client\.env.example` to `client\.env` (set `VITE_API_BASE_URL=/api`, `VITE_SOCKET_URL=http://localhost:5000`, `VITE_ENABLE_DEMO_PANEL=true` for development).
3. Run `npm run seed` to populate verified OSM / approximate demo stops, routes, shuttles, schedules, alerts, and demo accounts.
4. Run `npm run dev` and open `http://localhost:5173`.

## Items Requiring Local Environment / Field Execution
- Running `npm test` end-to-end (including `server/tests/authAndApi.test.js`) once `mongodb-memory-server` finishes caching its MongoDB binary or a local MongoDB instance is provided.
- Running live browser verification across Student, Driver, and Admin views against seeded MongoDB, testing hardware mobile GPS, and populating `docs/USABILITY_TEST_PLAN.md` with real participant sessions.
- Deploying backend to Render, frontend to Vercel, and database to MongoDB Atlas (documented in `README.md`).
