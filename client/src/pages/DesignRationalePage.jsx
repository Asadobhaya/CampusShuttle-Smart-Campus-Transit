import { useState } from 'react';
import { Accessibility, BookOpen, Cpu, Eye, Layers, Sparkles } from 'lucide-react';
import OccupancyGauge from '../components/student/OccupancyGauge';
import StatusBadge from '../components/ui/StatusBadge';
import StaticHeroSvg from '../components/graphics/StaticHeroSvg';

const NIELSEN_HEURISTICS = [
  {
    num: 1,
    name: 'Visibility of System Status',
    impl: 'Explicit tracking-mode badges (Live GPS, DEMO SIMULATION, Scheduled Estimate), Socket.IO connection pills, last-synced timestamps, stale location warnings (>2 min), and live 20-minute check-in countdowns.',
    files: 'StatusBadge.jsx, EtaOverviewCards.jsx, StudentDashboard.jsx',
  },
  {
    num: 2,
    name: 'Match Between System & Real World',
    impl: 'Uses familiar IST commute terminology (Faizabad, Koral, Sihala, Kahuta Road, Morning To IST / Afternoon From IST) and Seat Alert levels (Seats Available, Moderate, Full) rather than raw database flags.',
    files: 'ScheduleSection.jsx, StudentMapSection.jsx, seedData.js',
  },
  {
    num: 3,
    name: 'User Control and Freedom',
    impl: 'Students can cancel active check-ins anytime; admins can pause/resume/reset/stop simulations; map supports switching between Map + List and Text-Only views; Guided Tour can be skipped or revisited anytime.',
    files: 'StopCheckInPanel.jsx, AdminOverviewPanel.jsx, GuidedTourModal.jsx',
  },
  {
    num: 4,
    name: 'Consistency and Standards',
    impl: 'Single SVG icon family (Lucide React), unified CSS design tokens (tokens.css), shared card/button/badge primitives, and consistent REST error extraction.',
    files: 'tokens.css, global.css, StatusBadge.jsx',
  },
  {
    num: 5,
    name: 'Error Prevention',
    impl: 'ConfirmDialog guards destructive actions (ending a trip, cancelling a check-in, deleting routes/stops/shuttles/alerts); duplicate stop check-ins are blocked; invalid form fields validate inline before submission.',
    files: 'ConfirmDialog.jsx, StopCheckInPanel.jsx, LoginPage.jsx, RegisterPage.jsx',
  },
  {
    num: 6,
    name: 'Recognition Rather Than Recall',
    impl: 'Pre-populated route/stop selectors, visible Map Legend & Status Key, active stop cards showing coordinates/provenance, and explicit time-ago formatting.',
    files: 'StudentMapSection.jsx, GuidedTourModal.jsx',
  },
  {
    num: 7,
    name: 'Flexibility and Efficiency of Use',
    impl: 'One-tap official Seat Alert buttons for drivers, Quick Check-In right inside map stop popups, shift-tab presets on Schedules, and role-scoped home redirects.',
    files: 'DriverOccupancyPanel.jsx, StudentMapSection.jsx, AuthContext.jsx',
  },
  {
    num: 8,
    name: 'Aesthetic and Minimalist Design',
    impl: 'Calm Midnight Navy/Teal palette on #F4F7FA surfaces with 8px spacing rhythm, avoiding meaningless charts, decorative clutter, or generic dark glassmorphism.',
    files: 'tokens.css, LandingPage.jsx',
  },
  {
    num: 9,
    name: 'Help Users Recognize, Diagnose & Recover from Errors',
    impl: 'Dedicated StateMessage error/empty/stale cards with Retry buttons, inline field validation messages, 429 cooldown explanations, and automatic REST fallback when Socket.IO disconnects.',
    files: 'StateMessage.jsx, SeatAlertPanel.jsx, SocketContext.jsx',
  },
  {
    num: 10,
    name: 'Help and Documentation',
    impl: 'First-time skippable Guided Tour, persistent Tour & Legend modal in the header, "How CampusShuttle Works" on landing, and this /design-rationale page.',
    files: 'GuidedTourModal.jsx, AppLayout.jsx, DesignRationalePage.jsx',
  },
];

const CG_TECHNIQUES = [
  {
    title: 'Animated SVG Route Drawing',
    detail: 'Dual-layer Leaflet polyline pairing a solid base corridor with an animated dashed SVG overlay (stroke-dasharray / stroke-dashoffset keyframes) to convey travel direction without hiding stop labels.',
    file: 'StudentMapSection.jsx + global.css (.cs-route-polyline-animated)',
  },
  {
    title: 'Animated SVG Occupancy Gauge',
    detail: 'Semi-circular SVG arc gauge computing exact arc length (π × r) and animating stroke-dashoffset transitions between EMPTY (22%), MODERATE (58%), and FULL (96%) alongside readable text and icons.',
    file: 'OccupancyGauge.jsx',
  },
  {
    title: 'Custom SVG Markers & Directional Bearings',
    detail: 'Programmatic SVG DivIcons differentiate IST Campus, OSM-verified stops, Approximate Demo stops, mid-segment direction arrows, and rotated shuttle markers (GPS vs SIM) via spherical bearing math.',
    file: 'StudentMapSection.jsx + transitUtils.js (getBearingDegrees)',
  },
  {
    title: 'Smooth Marker Interpolation',
    detail: 'Uses requestAnimationFrame with cubic ease-out interpolation over 950ms between received coordinates so active shuttles glide smoothly instead of teleporting (snaps immediately under prefers-reduced-motion).',
    file: 'InterpolatedShuttleMarker.jsx',
  },
  {
    title: 'Lazy-Loaded Corridor Canvas + Static SVG Fallback',
    detail: 'React.lazy HTML5 HiDPI <canvas> renders a low-poly shuttle moving along a cubic Bézier Expressway curve with subtle orbital/grid geometry, Pause/Play toggle, and automatic StaticHeroSvg fallback.',
    file: 'HeroShuttleCanvas.jsx + StaticHeroSvg.jsx + LandingPage.jsx',
  },
];

export default function DesignRationalePage() {
  const [previewOcc, setPreviewOcc] = useState('MODERATE');

  return (
    <div className="container py-4 py-md-5">
      <header className="cs-card p-4 p-md-5 mb-4">
        <div className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill mb-2 small fw-semibold" style={{ backgroundColor: 'var(--cs-info-bg)', color: 'var(--cs-info)' }}>
          <BookOpen size={15} aria-hidden="true" />
          <span>HCI &amp; Computer Graphics Evidence</span>
        </div>
        <h1 className="h2 fw-bold mb-2">CampusShuttle Design Rationale &amp; CG Documentation</h1>
        <p className="cs-text-muted mb-0" style={{ maxWidth: '72ch' }}>
          Documents the Human-Computer Interaction principles, accessibility engineering, and
          Computer Graphics techniques implemented directly in the CampusShuttle codebase by Team
          Khaksar (IST Islamabad).
        </p>
      </header>

      {/* Live Interactive Mini Previews */}
      <section className="row g-4 mb-4" aria-label="Interactive CG component previews">
        <div className="col-lg-5">
          <div className="cs-card p-4 h-100">
            <div className="d-flex align-items-center gap-2 mb-2">
              <Sparkles size={18} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
              <h2 className="h5 fw-bold mb-0">Live SVG Occupancy Gauge</h2>
            </div>
            <p className="small cs-text-muted mb-3">
              Test state transitions combining SVG stroke-dashoffset animation, color, icon, and
              text label:
            </p>
            <OccupancyGauge occupancy={previewOcc} />
            <div className="d-flex justify-content-center gap-2 mt-3 flex-wrap">
              {['EMPTY', 'MODERATE', 'FULL'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`btn btn-sm cs-btn-touch px-3 ${
                    previewOcc === lvl ? 'cs-btn-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setPreviewOcc(lvl)}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="cs-card p-4 h-100 d-flex flex-column justify-content-between gap-3">
            <div>
              <div className="d-flex align-items-center gap-2 mb-2">
                <Layers size={18} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                <h2 className="h5 fw-bold mb-0">Non-Color-Only Status Encoding &amp; Vector Fallback</h2>
              </div>
              <p className="small cs-text-muted mb-3">
                Every semantic state pairs a color token with a Lucide icon and explicit label:
              </p>
              <div className="d-flex flex-wrap gap-2 mb-3">
                <StatusBadge status="LIVE_GPS" />
                <StatusBadge status="DEMO_SIMULATION" />
                <StatusBadge status="SCHEDULED" />
                <StatusBadge status="EMPTY" />
                <StatusBadge status="MODERATE" />
                <StatusBadge status="FULL" />
                <StatusBadge status="CRITICAL" />
              </div>
            </div>
            <StaticHeroSvg />
          </div>
        </div>
      </section>

      {/* Nielsen's 10 Heuristics */}
      <section className="cs-card p-4 mb-4" aria-labelledby="nielsen-heading">
        <div className="d-flex align-items-center gap-2 mb-3">
          <Eye size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
          <h2 id="nielsen-heading" className="h4 fw-bold mb-0">
            Nielsen&apos;s 10 Usability Heuristics in Practice
          </h2>
        </div>
        <div className="row g-3">
          {NIELSEN_HEURISTICS.map((h) => (
            <div key={h.num} className="col-md-6">
              <div
                className="p-3 rounded border h-100"
                style={{ backgroundColor: 'var(--cs-surface-subtle)', borderColor: 'var(--cs-border)' }}
              >
                <div className="fw-bold small mb-1">
                  {h.num}. {h.name}
                </div>
                <p className="small cs-text-muted mb-1">{h.impl}</p>
                <div className="small" style={{ color: 'var(--cs-teal)' }}>
                  <code>{h.files}</code>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Fitts, Hick, Gestalt, Shneiderman & WCAG */}
      <section className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="cs-card p-4 h-100">
            <h2 className="h5 fw-bold mb-3">Laws of UX &amp; Shneiderman&apos;s Golden Rules</h2>
            <ul className="small d-flex flex-column gap-2 mb-0">
              <li>
                <strong>Fitts&apos;s Law:</strong> Primary controls use <code>.cs-btn-touch</code>{' '}
                (48&times;48 CSS px minimum) and a fixed mobile thumb-zone bottom bar in{' '}
                <code>AppLayout.jsx</code>.
              </li>
              <li>
                <strong>Hick&apos;s Law:</strong> Student, Driver, and Admin consoles split workflows
                into focused section tabs with progressive disclosure rather than crowding every
                control onto one long scroll.
              </li>
              <li>
                <strong>Gestalt Principles:</strong> Common region cards, 8px proximity rhythm,
                figure-ground surface contrast (<code>#F4F7FA</code> vs <code>#FFFFFF</code>),
                and route polyline continuity connect related stops visually.
              </li>
              <li>
                <strong>Shneiderman&apos;s 8 Golden Rules:</strong> Consistent action placement,
                confirmation dialogs for irreversible end-trip/delete actions, informative feedback
                toasts, and zero-effort session restoration via HTTP-only cookies.
              </li>
            </ul>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="cs-card p-4 h-100">
            <div className="d-flex align-items-center gap-2 mb-3">
              <Accessibility size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
              <h2 className="h5 fw-bold mb-0">WCAG 2.2 AA &amp; Responsive Engineering</h2>
            </div>
            <ul className="small d-flex flex-column gap-2 mb-0">
              <li>
                Semantic landmarks (<code>&lt;header&gt;</code>, <code>&lt;nav&gt;</code>,{' '}
                <code>&lt;main id=&quot;main-content&quot;&gt;</code>, <code>&lt;footer&gt;</code>)
                and skip-to-content link.
              </li>
              <li>
                Full keyboard-accessible <strong>Text / List Only</strong> alternative alongside the
                Leaflet map in <code>StudentMapSection.jsx</code>.
              </li>
              <li>
                <code>aria-live=&quot;polite&quot;</code> regions announce incoming alerts,
                occupancy updates, and active stop details without stealing focus.
              </li>
              <li>
                Persistent Light/Dark theme respecting <code>prefers-color-scheme</code> with
                verified dark-mode overrides for forms, tables, modals, badges, and outline buttons,
                plus <code>prefers-reduced-motion</code> disabling animations globally.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Computer Graphics Techniques */}
      <section className="cs-card p-4" aria-labelledby="cg-heading">
        <div className="d-flex align-items-center gap-2 mb-3">
          <Cpu size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
          <h2 id="cg-heading" className="h4 fw-bold mb-0">
            Implemented Computer Graphics Techniques
          </h2>
        </div>
        <div className="row g-3">
          {CG_TECHNIQUES.map((cg) => (
            <div key={cg.title} className="col-md-6">
              <div
                className="p-3 rounded border h-100"
                style={{ backgroundColor: 'var(--cs-surface-subtle)', borderColor: 'var(--cs-border)' }}
              >
                <div className="fw-bold small mb-1">{cg.title}</div>
                <p className="small cs-text-muted mb-1">{cg.detail}</p>
                <div className="small" style={{ color: 'var(--cs-teal)' }}>
                  <code>{cg.file}</code>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
