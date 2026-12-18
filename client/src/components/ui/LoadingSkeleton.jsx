export default function LoadingSkeleton({ lines = 3, height = '1rem', className = '' }) {
  return (
    <div className={`cs-card p-3 ${className}`} aria-busy="true" aria-label="Loading content">
      <div className="placeholder-glow d-flex flex-column gap-2">
        {Array.from({ length: lines }).map((_, idx) => (
          <span
            key={idx}
            className="placeholder rounded"
            style={{
              height,
              width: idx === 0 ? '60%' : idx === lines - 1 ? '45%' : '90%',
            }}
          />
        ))}
      </div>
    </div>
  );
}
