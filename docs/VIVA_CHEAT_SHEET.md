# CampusShuttle — On-Spot Viva Change Cheat Sheet

## Quick Tip: Open the Clean VS Code View
In VS Code, open **`CampusShuttle.code-workspace`** (`File -> Open Workspace from File...`) to see all folders labeled cleanly at the top of the Explorer without `node_modules` or `dist` clutter:

1. **1. HTML & Logo (client)** → `client/index.html`, `client/public/images/`
2. **2. CSS & Colors (styles)** → `client/src/styles/tokens.css`, `client/src/styles/global.css`
3. **3. Pages (JSX + Bootstrap)** → Landing, Login, Register, Student, Driver, Admin pages
4. **4. Components (UI / Booking / Invoice)** → Seat booking, invoice modal, map, admin panels
5. **5. Backend JS & MongoDB (server)** → Express APIs, models, controllers, routes, sockets
6. **6. Viva Cheat Sheet & Docs** → This guide, `QA_AUDIT_REPORT.md`, `TEST_PLAN.md`, PDF guide

*(Note: Files were **not** moved on disk so React, Vite, Express, MongoDB, and GitHub stay 100% intact and working.)*

---

## Where Is Each Technology Located?

| Technology | Exact Folder / File |
|---|---|
| **HTML** | `client/index.html` (root webpage, title, fonts, favicon) |
| **CSS & Colors** | `client/src/styles/tokens.css` (brand colors, light/dark themes) and `client/src/styles/global.css` (layouts, seat grid, invoice print styles) |
| **Plain JS Text/Config** | `client/src/siteConfig.js` (website name, hero headline, subtitle, button labels, image paths) |
| **Bootstrap 5 & JSX Pages** | `client/src/pages/*.jsx` (`LandingPage.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`, `StudentDashboard.jsx`, `DriverDashboard.jsx`, `AdminDashboard.jsx`) |
| **New Seat Booking & Invoice UI** | `client/src/components/student/SeatBookingPanel.jsx`, `client/src/components/student/InvoiceModal.jsx`, `client/src/components/admin/AdminBookingsPanel.jsx` |
| **Images / Logo** | `client/public/images/` (`logo.jpg`, `hero-shuttle.jpg`, `shuttle-interior.jpg`, `campus-stop.jpg`) |
| **Node.js / Express Backend** | `server/app.js`, `server/routes/*.js`, `server/controllers/*.js` |
| **MongoDB Models (Mongoose)** | `server/models/*.js` (`User.js`, `Route.js`, `Stop.js`, `Shuttle.js`, `Schedule.js`, `Trip.js`, `StopCheckIn.js`, `Alert.js`, `Notification.js`, `SeatBooking.js`, `OccupancyReport.js`) |

---

## Instant On-Spot Viva Changes (Save → Browser Auto-Updates)

| What Examiner Asks | File to Open | Exact Line / Variable |
|---|---|---|
| Change browser tab title | `client/index.html` | Line 11: `<title>CampusShuttle — Smart Campus Transit</title>` |
| Change website name / subtitle / footer | `client/src/siteConfig.js` | Lines 33–37: `brand.name`, `brand.subtitle`, `brand.footerText` |
| Change hero headline / button text | `client/src/siteConfig.js` | Lines 40–47: `titlePrefix`, `titleHighlight`, `primaryButton`, `secondaryButton` |
| Change brand colors (Navy / Blue / Teal) | `client/src/styles/tokens.css` | Lines 3–6: `--cs-navy`, `--cs-deep-blue`, `--cs-teal`, `--cs-teal-hover` |
| Change dark mode background colors | `client/src/styles/tokens.css` | Lines 53–59: `[data-theme='dark']` |
| Change seat button colors / bus cabin / invoice print CSS | `client/src/styles/global.css` | Search `.cs-seat-btn`, `.cs-bus-cabin`, or `.cs-invoice-printable` |
| Change website logo or hero bus photo | `client/public/images/` | Replace `logo.jpg` or `hero-shuttle.jpg` (or update path in `client/src/siteConfig.js`) |
| Change seat booking ticket price (PKR) | `server/models/SeatBooking.js` | Line 6: `export const STANDARD_SEAT_FARE_PKR = 150;` |
| Add/change payment methods (EasyPaisa/JazzCash/etc.) | `server/models/SeatBooking.js` | Line 5: `export const PAYMENT_METHODS = ['EASYPAISA', 'JAZZCASH', 'CARD', 'CAMPUS_WALLET'];` |
| Change toast popup corner | `client/src/App.jsx` | Line 23: `position="bottom-right"` |
| Check / change demo login accounts | `server/controllers/authController.js` | Lines 131–150 (`getDemoAccounts`) |

---

## Default Demo Logins (for Presentation)
- **Student:** `maaz.student@ist.edu.pk` / `IstStudent#2025`
- **Approved Driver:** `tariq.driver@ist.edu.pk` / `IstDriver#2025`
- **Admin:** `transport.admin@ist.edu.pk` / `IstAdmin#2025`

## How to Run Live for Viva
```powershell
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api/health`
- Frontend changes (`client/`) appear **instantly** on save (Vite HMR). Backend changes (`server/`) auto-restart via `node --watch`.
