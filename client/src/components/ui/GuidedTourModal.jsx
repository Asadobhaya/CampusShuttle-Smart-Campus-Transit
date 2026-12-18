import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  HelpCircle,
  MapPin,
  Navigation,
  Radio,
  Users,
  X,
} from 'lucide-react';
import StatusBadge from './StatusBadge';

export const TOUR_STORAGE_KEY = 'cs_tour_done_v1';

const TOUR_STEPS = [
  {
    title: '1. Pick Your Corridor & Check Mode',
    Icon: Compass,
    body: 'Choose your corridor (e.g., Faizabad, Rawalpindi Saddar, Sihala) to view ordered stops and ETA estimates. CampusShuttle always distinguishes Live GPS, Demo Simulation, and Scheduled Timetables.',
  },
  {
    title: '2. Read Seat Alert Honestly',
    Icon: Users,
    body: 'Official occupancy (EMPTY, MODERATE, FULL) is confirmed by the assigned driver. Student crowd reports remain clearly labeled as unverified and never overwrite driver status.',
  },
  {
    title: '3. Check In While Waiting',
    Icon: MapPin,
    body: 'Tap Check In at your stop so your assigned route driver sees waiting demand. Check-ins expire automatically after 20 minutes and allow one active check-in at a time.',
  },
  {
    title: '4. Map Alternatives & Accessibility',
    Icon: Navigation,
    body: 'Switch between Map + List and Text / List Only anytime. All status indicators pair icons with readable text, and you can toggle light/dark mode or revisit this guide from the top bar.',
  },
];

export default function GuidedTourModal({ open, initialMode = 'tour', onClose }) {
  const [mode, setMode] = useState(initialMode); // 'tour' | 'legend'
  const [stepIdx, setStepIdx] = useState(0);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode, open]);

  useEffect(() => {
    if (!open) return undefined;
    closeBtnRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const step = TOUR_STEPS[stepIdx];
  const StepIcon = step.Icon;

  const handleFinish = () => {
    onClose(true);
  };

  return (
    <div
      className="cs-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div className="cs-card p-4 cs-modal-panel" style={{ maxWidth: '580px' }}>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <HelpCircle size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="guide-modal-title" className="h5 fw-bold mb-0">
              CampusShuttle Guide &amp; Map Legend
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-sm btn-outline-secondary cs-icon-btn"
            onClick={handleFinish}
            aria-label="Close guide"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="cs-tab-strip mb-3" role="group" aria-label="Guide view switcher">
          <button
            type="button"
            className={`cs-tab-btn ${mode === 'tour' ? 'active' : ''}`}
            onClick={() => setMode('tour')}
          >
            Quick Guided Tour
          </button>
          <button
            type="button"
            className={`cs-tab-btn ${mode === 'legend' ? 'active' : ''}`}
            onClick={() => setMode('legend')}
          >
            Map Legend &amp; Status Key
          </button>
        </div>

        {mode === 'tour' ? (
          <div>
            <div
              className="p-3 rounded border mb-3"
              style={{ backgroundColor: 'var(--cs-surface-subtle)', borderColor: 'var(--cs-border)' }}
            >
              <div className="d-flex align-items-center gap-2 mb-2">
                <StepIcon size={18} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                <h3 className="h6 fw-bold mb-0">{step.title}</h3>
              </div>
              <p className="small cs-text-muted mb-0">{step.body}</p>
            </div>

            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <span className="small cs-text-muted">
                Step {stepIdx + 1} of {TOUR_STEPS.length}
              </span>

              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary cs-btn-touch px-3"
                  onClick={handleFinish}
                >
                  Skip
                </button>
                {stepIdx > 0 && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary cs-btn-touch px-3"
                    onClick={() => setStepIdx((i) => i - 1)}
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                    <span>Back</span>
                  </button>
                )}
                {stepIdx < TOUR_STEPS.length - 1 ? (
                  <button
                    type="button"
                    className="btn cs-btn-primary cs-btn-touch px-3"
                    onClick={() => setStepIdx((i) => i + 1)}
                  >
                    <span>Next</span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn cs-btn-primary cs-btn-touch px-4"
                    onClick={handleFinish}
                  >
                    Done
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="d-flex flex-column gap-3 small">
            <div>
              <h3 className="h6 fw-bold mb-2">Tracking Modes (Strict Honesty Policy)</h3>
              <div className="d-flex flex-column gap-2">
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <StatusBadge status="LIVE_GPS" />
                  <span className="cs-text-muted text-end">Real driver browser GPS during active trip</span>
                </div>
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <StatusBadge status="DEMO_SIMULATION" />
                  <span className="cs-text-muted text-end">Server-controlled route simulation (not real GPS)</span>
                </div>
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <StatusBadge status="SCHEDULED" />
                  <span className="cs-text-muted text-end">Configured shift timetable estimate</span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-top" style={{ borderColor: 'var(--cs-border)' }}>
              <h3 className="h6 fw-bold mb-2">Map Markers &amp; Coordinate Provenance</h3>
              <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
                <li className="d-flex align-items-center gap-2">
                  <span className="rounded-circle d-inline-block" style={{ width: 12, height: 12, backgroundColor: '#142B4A' }} />
                  <span><strong>IST Campus:</strong> Destination campus stop on Islamabad Expressway.</span>
                </li>
                <li className="d-flex align-items-center gap-2">
                  <span className="rounded-circle d-inline-block" style={{ width: 12, height: 12, backgroundColor: '#087F8C' }} />
                  <span><strong>OSM Nominatim Stop:</strong> Verified against OpenStreetMap Nominatim.</span>
                </li>
                <li className="d-flex align-items-center gap-2">
                  <span className="rounded-circle d-inline-block" style={{ width: 12, height: 12, backgroundColor: '#B86E08' }} />
                  <span><strong>Approx. Demo Stop:</strong> Approximate demonstration coordinate along corridor.</span>
                </li>
                <li className="d-flex align-items-center gap-2">
                  <Radio size={14} style={{ color: '#B86E08' }} aria-hidden="true" />
                  <span><strong>Shuttle Markers:</strong> Rotated by travel heading; labeled <code>GPS</code> or <code>SIM</code>.</span>
                </li>
              </ul>
            </div>

            <div className="d-flex justify-content-end pt-2">
              <button type="button" className="btn cs-btn-primary cs-btn-touch px-4" onClick={handleFinish}>
                Got It
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
