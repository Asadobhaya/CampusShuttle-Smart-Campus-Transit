import { useState } from 'react';
import { AlertCircle, CheckCircle2, ShieldCheck, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { transitService } from '../../services/transitService';
import { extractApiError } from '../../services/api';
import OccupancyGauge from '../student/OccupancyGauge';
import StateMessage from '../ui/StateMessage';
import { formatTimeAgo, getOccupancySourceLabel } from '../../utils/transitUtils';

const OCCUPANCY_BUTTONS = [
  { level: 'EMPTY', label: 'EMPTY — Seats Open', variant: 'outline-success', activeBg: 'var(--cs-success)', Icon: CheckCircle2 },
  { level: 'MODERATE', label: 'MODERATE — Filling', variant: 'outline-warning', activeBg: 'var(--cs-warning)', Icon: Users },
  { level: 'FULL', label: 'FULL — No Seats', variant: 'outline-danger', activeBg: 'var(--cs-danger)', Icon: AlertCircle },
];

export default function DriverOccupancyPanel({ assignedShuttle, onUpdated }) {
  const [note, setNote] = useState('');
  const [updatingLevel, setUpdatingLevel] = useState(null);

  if (!assignedShuttle) {
    return (
      <StateMessage
        variant="empty"
        title="No Shuttle Assigned"
        message="Official Seat Alert updates require an assigned shuttle."
      />
    );
  }

  const handleOneTapUpdate = async (level) => {
    setUpdatingLevel(level);
    try {
      const res = await transitService.updateOfficialOccupancy(assignedShuttle._id, {
        occupancy: level,
        note: note.trim() || undefined,
      });
      toast.success(res.message || `Official occupancy set to ${level}.`);
      setNote('');
      await onUpdated();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update official occupancy.'));
    } finally {
      setUpdatingLevel(null);
    }
  };

  return (
    <section className="cs-card p-3 p-md-4 h-100" aria-labelledby="driver-occ-heading">
      <div className="d-flex align-items-center gap-2 mb-1">
        <ShieldCheck size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
        <h2 id="driver-occ-heading" className="h5 fw-bold mb-0">
          One-Tap Official Seat Alert
        </h2>
      </div>
      <p className="small cs-text-muted mb-3">
        Updates are recorded as official driver-confirmed capacity for{' '}
        <strong>{assignedShuttle.busNumber}</strong>.
      </p>

      <div className="row g-3 align-items-center">
        <div className="col-sm-5">
          <div
            className="p-3 rounded border text-center"
            style={{ backgroundColor: 'var(--cs-surface-subtle)', borderColor: 'var(--cs-border)' }}
          >
            <OccupancyGauge occupancy={assignedShuttle.occupancy} size="sm" />
            <div className="small cs-text-muted mt-2">
              <div>{getOccupancySourceLabel(assignedShuttle.occupancySource)}</div>
              <div>{formatTimeAgo(assignedShuttle.occupancyUpdatedAt)}</div>
            </div>
          </div>
        </div>

        <div className="col-sm-7">
          <div className="mb-2">
            <label htmlFor="driver-occ-note" className="form-label small fw-semibold mb-1">
              Optional Note (before tapping status)
            </label>
            <input
              id="driver-occ-note"
              type="text"
              className="form-control form-control-sm"
              maxLength={200}
              placeholder="e.g., Leaving Faizabad with 10 seats open"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div className="d-grid gap-2">
            {OCCUPANCY_BUTTONS.map(({ level, label, variant, activeBg, Icon }) => {
              const isCurrent = assignedShuttle.occupancy === level;
              const busy = updatingLevel === level;
              return (
                <button
                  key={level}
                  type="button"
                  className={`btn btn-${variant} cs-btn-touch justify-content-start px-3`}
                  style={
                    isCurrent
                      ? { backgroundColor: activeBg, color: '#ffffff', borderColor: activeBg }
                      : undefined
                  }
                  disabled={Boolean(updatingLevel)}
                  onClick={() => handleOneTapUpdate(level)}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{busy ? 'Saving...' : label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
