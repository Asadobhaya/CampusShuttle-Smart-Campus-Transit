# CampusShuttle — Final Handoff

## Project Summary
**CampusShuttle — Smart Campus & Faizabad Commute Tracker** (Team Khaksar, IST Islamabad) is a full-stack MERN transportation platform featuring a 4-section landing experience with real shuttle photography, interactive Leaflet + OpenStreetMap corridor tracking, Socket.IO real-time updates, and Student, Driver, and Admin consoles.

## Repository Map
- `client/`: React 18 + Vite + Bootstrap 5 frontend (`tokens.css`, `global.css`, `siteConfig.js`, `StaticHeroSvg.jsx`, `StudentMapSection.jsx`, Student/Driver/Admin consoles, Light/Dark themes).
- `server/`: Express + Mongoose + Socket.IO backend (10 Mongoose models, JWT HTTP-only cookies + CSRF origin guard, `userIdentity.js` uniqueness checks, ETA service, Demo Simulation Engine, user delete + CSV delay logs, seed script, automated tests).
- `docs/`: `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `API_REFERENCE.md`, `HCI_Case_Study.md`, `USABILITY_TEST_PLAN.md`, `PRESENTATION_NOTES.md`, `CampusShuttle_Project_File_Guide.pdf`.
- `postman/`: `CampusShuttle.postman_collection.json`.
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
- Push latest UI/3D updates to GitHub (`git add . && git commit && git push origin main`) when ready to sync the remote repository.
- Run `npm test` once `mongodb-memory-server` is cached if full MongoDB integration test execution is needed locally.
