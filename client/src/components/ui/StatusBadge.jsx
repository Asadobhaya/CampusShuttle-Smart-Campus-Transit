import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Navigation,
  Radio,
  Users,
} from 'lucide-react';

const STATUS_MAP = {
  // Occupancy
  EMPTY: { label: 'Seats Available', className: 'cs-badge-success', Icon: CheckCircle2 },
  MODERATE: { label: 'Moderate', className: 'cs-badge-warning', Icon: Users },
  FULL: { label: 'Full', className: 'cs-badge-danger', Icon: AlertCircle },

  // Alert severity
  INFO: { label: 'Info', className: 'cs-badge-info', Icon: Info },
  WARNING: { label: 'Delay / Warning', className: 'cs-badge-warning', Icon: AlertTriangle },
  CRITICAL: { label: 'Critical Alert', className: 'cs-badge-danger', Icon: AlertCircle },

  // Tracking modes
  LIVE_GPS: { label: 'Live GPS', className: 'cs-badge-success', Icon: Navigation },
  DEMO_SIMULATION: { label: 'DEMO SIMULATION', className: 'cs-badge-warning', Icon: Radio },
  SCHEDULED: { label: 'Scheduled Estimate', className: 'cs-badge-info', Icon: Clock },

  // Service / Trip status
  ACTIVE: { label: 'Active', className: 'cs-badge-success', Icon: CheckCircle2 },
  IDLE: { label: 'Idle', className: 'cs-badge-neutral', Icon: Clock },
  PAUSED: { label: 'Paused', className: 'cs-badge-warning', Icon: Clock },
  ENDED: { label: 'Ended', className: 'cs-badge-neutral', Icon: CheckCircle2 },
  RESOLVED: { label: 'Resolved', className: 'cs-badge-success', Icon: CheckCircle2 },
  MAINTENANCE: { label: 'Maintenance', className: 'cs-badge-warning', Icon: AlertTriangle },
  OFFLINE: { label: 'Offline', className: 'cs-badge-danger', Icon: AlertCircle },
};

export default function StatusBadge({ status, labelOverride, className = '' }) {
  const key = String(status || '').toUpperCase();
  const config = STATUS_MAP[key] || {
    label: status || 'Unknown',
    className: 'cs-badge-neutral',
    Icon: Info,
  };
  const Icon = config.Icon;

  return (
    <span className={`cs-status-badge ${config.className} ${className}`}>
      <Icon size={14} aria-hidden="true" />
      <span>{labelOverride || config.label}</span>
    </span>
  );
}
