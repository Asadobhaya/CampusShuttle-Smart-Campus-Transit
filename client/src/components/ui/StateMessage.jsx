import { AlertTriangle, Inbox, RefreshCw, WifiOff } from 'lucide-react';

const VARIANT_CONFIG = {
  error: {
    Icon: AlertTriangle,
    color: 'var(--cs-danger)',
    title: 'Unable to load data',
  },
  empty: {
    Icon: Inbox,
    color: 'var(--cs-text-secondary)',
    title: 'No records available',
  },
  stale: {
    Icon: WifiOff,
    color: 'var(--cs-warning)',
    title: 'Data may be stale or offline',
  },
};

export default function StateMessage({
  variant = 'empty',
  title,
  message,
  onRetry,
  actionLabel = 'Try Again',
  children,
}) {
  const cfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.empty;
  const Icon = cfg.Icon;

  return (
    <div
      className="cs-card p-4 text-center d-flex flex-column align-items-center justify-content-center gap-2"
      role={variant === 'error' ? 'alert' : 'status'}
    >
      <Icon size={28} style={{ color: cfg.color }} aria-hidden="true" />
      <h3 className="h6 fw-semibold mb-0">{title || cfg.title}</h3>
      {message && <p className="small cs-text-muted mb-1" style={{ maxWidth: '46ch' }}>{message}</p>}
      {onRetry && (
        <button
          type="button"
          className="btn btn-outline-primary cs-btn-touch mt-2"
          onClick={onRetry}
        >
          <RefreshCw size={16} aria-hidden="true" />
          <span>{actionLabel}</span>
        </button>
      )}
      {children}
    </div>
  );
}
