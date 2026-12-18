import StatusBadge from '../ui/StatusBadge';

const GAUGE_CONFIG = {
  EMPTY: {
    percent: 22,
    stroke: 'var(--cs-success)',
    headline: 'Seats Available',
    detail: 'Plenty of seats open',
  },
  MODERATE: {
    percent: 58,
    stroke: 'var(--cs-warning)',
    headline: 'Moderate Load',
    detail: 'Some seats remaining',
  },
  FULL: {
    percent: 96,
    stroke: 'var(--cs-danger)',
    headline: 'Bus Full',
    detail: 'Standing room only / full',
  },
};

export default function OccupancyGauge({ occupancy = 'EMPTY', size = 'md' }) {
  const key = String(occupancy || 'EMPTY').toUpperCase();
  const cfg = GAUGE_CONFIG[key] || GAUGE_CONFIG.EMPTY;

  // Semicircle radius 56 -> arc length = pi * 56 ≈ 175.93
  const radius = 56;
  const arcLength = Math.PI * radius;
  const dashOffset = arcLength * (1 - cfg.percent / 100);
  const width = size === 'sm' ? 128 : 164;
  const height = size === 'sm' ? 78 : 98;

  return (
    <div className="d-flex flex-column align-items-center text-center">
      <svg
        width={width}
        height={height}
        viewBox="0 0 160 96"
        role="img"
        aria-label={`Shuttle occupancy gauge: ${cfg.headline} (${cfg.percent}%)`}
      >
        <path
          d="M 24 80 A 56 56 0 0 1 136 80"
          fill="none"
          stroke="var(--cs-border)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          className="cs-gauge-arc"
          d="M 24 80 A 56 56 0 0 1 136 80"
          fill="none"
          stroke={cfg.stroke}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={arcLength}
          strokeDashoffset={dashOffset}
        />
        <text
          x="80"
          y="66"
          textAnchor="middle"
          fill="var(--cs-text-primary)"
          fontSize="16"
          fontWeight="700"
        >
          {cfg.percent}%
        </text>
        <text
          x="80"
          y="83"
          textAnchor="middle"
          fill="var(--cs-text-secondary)"
          fontSize="10"
          fontWeight="600"
        >
          {key}
        </text>
      </svg>

      <div className="mt-1 d-flex flex-column align-items-center gap-1">
        <StatusBadge status={key} />
        <span className="small cs-text-muted">{cfg.detail}</span>
      </div>
    </div>
  );
}
