# CampusShuttle — Final Viva Preparation Cheat Sheet

**Live Website (Vercel):** `https://campusshuttle-smart-campus-transit.vercel.app`  
**Live Backend API (Render):** `https://campusshuttle-smart-campus-transit.onrender.com/api/health`  
**GitHub Repo:** `https://github.com/Asadobhaya/CampusShuttle-Smart-Campus-Transit`

---

## 1. Quick Answer: Where Is Each File Located?

Open **`CampusShuttle.code-workspace`** in VS Code (`File -> Open Workspace from File...`) to see all folders labeled cleanly without `node_modules` or `dist` clutter.

| Technology / Feature | Exact Folder & File |
|---|---|
| **HTML (SPA Root Shell + Chatzy AI Pill)** | `client/index.html` |
| **CSS Theme Colors & Light/Dark Mode** | `client/src/styles/tokens.css` |
| **CSS Layouts, Mobile 2×2 Grids, Seat Grid, 1-Page Print** | `client/src/styles/global.css` |
| **Plain JS Text, Titles & Image Paths** | `client/src/siteConfig.js` |
| **Logo & Optimized Photos (417 KB total)** | `client/public/images/` (`logo.jpg`, `hero-shuttle.jpg`, `shuttle-interior.jpg`, `campus-stop.jpg`) |
| **Vercel SPA Refresh Rewrite Config** | `client/vercel.json` |
| **App Routing & Toast Position** | `client/src/App.jsx` |
| **Axios API Client + iOS Bearer Token Fallback** | `client/src/services/api.js` |
| **Auth State (Cookie + Bearer Token)** | `client/src/context/AuthContext.jsx` |
| **Real-Time Socket.IO Client** | `client/src/context/SocketContext.jsx` |
| **Pages (JSX + Bootstrap 5)** | `client/src/pages/` (`LandingPage.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`, `StudentDashboard.jsx`, `DriverDashboard.jsx`, `AdminDashboard.jsx`) |
| **Interactive Map & Shuttle Marker** | `client/src/components/student/StudentMapSection.jsx`, `InterpolatedShuttleMarker.jsx` |
| **Seat Booking UI (with live FULL lock)** | `client/src/components/student/SeatBookingPanel.jsx` |
| **Printable 1-Page Invoice Modal** | `client/src/components/student/InvoiceModal.jsx` |
| **Admin Bookings & Invoices Table** | `client/src/components/admin/AdminBookingsPanel.jsx` |
| **Express App, CORS(403), Security Middleware** | `server/app.js`, `server/middleware/auth.js`, `server/middleware/errorHandler.js` |
| **MongoDB Models (11 Mongoose Schemas)** | `server/models/` (`User.js`, `Route.js`, `Stop.js`, `Shuttle.js`, `Schedule.js`, `Trip.js`, `SeatBooking.js`, `StopCheckIn.js`, `Alert.js`, `Notification.js`, `OccupancyReport.js`) |
| **Seat Booking & FULL Lock API Logic** | `server/controllers/bookingController.js`, `server/routes/bookingRoutes.js` |
| **Auth Controller (bcrypt + JWT + Bearer token)** | `server/controllers/authController.js`, `server/routes/authRoutes.js` |
| **Socket.IO Server (Room Auth & Live Broadcasts)** | `server/sockets/socketServer.js` |
| **Automated Unit, Socket & Regression Tests** | `server/tests/` (`health.test.js`, `unitGuardsAndCsv.test.js`, `phase6SocketAndSim.test.js`, `bookingAndErrorHandler.test.js`) |

---

## 2. Instant On-Spot Viva Edits (Save → Auto-Updates)

| What Examiner Asks | File to Open | What to Edit |
|---|---|---|
| Change browser tab title | `client/index.html` | `<title>CampusShuttle — Smart Campus Transit</title>` |
| Change website name / footer / hero text | `client/src/siteConfig.js` | `brand.name`, `brand.footerText`, `hero.titlePrefix`, `hero.titleHighlight` |
| Change theme colors (Navy / Blue / Teal) | `client/src/styles/tokens.css` | `--cs-navy`, `--cs-deep-blue`, `--cs-teal`, `--cs-teal-hover` |
| Change dark mode colors | `client/src/styles/tokens.css` | `[data-theme='dark']` block |
| Change seat ticket fare (PKR) | `server/models/SeatBooking.js` | `export const STANDARD_SEAT_FARE_PKR = 150;` |
| Add/remove payment method | `server/models/SeatBooking.js` | `export const PAYMENT_METHODS = [...]` |
| Change seat grid colors / AISLE width | `client/src/styles/global.css` | `.cs-seat-btn`, `.cs-seat-row` |
| Change Chatzy AI pill text or color | `client/index.html` | `content: "CampusShuttle-AI";` inside `SHADOW_CSS` |
| Change invoice heading or print layout | `client/src/components/student/InvoiceModal.jsx` & `global.css` | `Transport Seat Invoice` & `@media print` |
| Change toast notification corner | `client/src/App.jsx` | `<Toaster position="bottom-right" ... />` |

---

## 3. Top Viva Questions & Short Winning Answers

- **Why is `index.html` so small?**  
  React is a Single-Page Application (SPA). `index.html` has one `<div id="root"></div>`, and React dynamically renders all HTML markup from `.jsx` files inside it without full-page reloads.
- **What happens when a driver marks a bus `FULL`?**  
  `POST /api/bookings` returns **`409 Conflict`** for today's date, and `SeatBookingPanel.jsx` listens to Socket.IO `occupancy:updated` to immediately lock seats and show a warning banner. Future dates stay open.
- **Why did Browser GPS jump from `0%` to `100%` during testing at IST?**  
  Because the laptop is physically at **IST Campus Main Gate** (Stop #5). Use **Admin → Demo Simulation Engine** to smoothly animate stops `1 -> 2 -> 3 -> 4 -> 5` during classroom demos.
- **If MongoDB Compass is closed on my laptop, does data still save?**  
  **Yes.** The live website (**Vercel**) sends requests to **Render**, which saves directly to **MongoDB Atlas** in the cloud 24/7. Compass is only a viewer.
- **How did you fix iPhone login bouncing back to `/login`?**  
  iOS Safari/Chrome blocks cross-site cookies between `*.vercel.app` and `*.onrender.com`. We added a **Bearer token fallback** (`Authorization: Bearer <token>` + Socket.IO `auth: { token }`) alongside HTTP-only cookies.
- **How does invoice printing avoid printing twice?**  
  Switched `.cs-invoice-printable` in `@media print` from `position: fixed` (which Chrome repeats on every page) to `position: absolute` with `100vh` print clamping so it prints once on `1/1`.

---

## 4. Demo Credentials (For Live Presentation)
- **Student:** `maaz.student@ist.edu.pk` / `IstStudent#2025`
- **Approved Driver:** `tariq.driver@ist.edu.pk` / `IstDriver#2025`
- **Admin:** `transport.admin@ist.edu.pk` / `IstAdmin#2025`

*(Pro Tip: Open `https://campusshuttle-smart-campus-transit.onrender.com/api/health` 1 minute before presenting so Render's free server wakes up before your live demo!)*
