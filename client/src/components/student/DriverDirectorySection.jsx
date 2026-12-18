import { Bus, Copy, PhoneCall, ShieldAlert, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';

export default function DriverDirectorySection({ drivers = [], loading, error, onRetry }) {
  const handleCopyPhone = async (phone, driverName) => {
    try {
      await navigator.clipboard.writeText(phone);
      toast.success(`Copied ${driverName}'s contact number.`);
    } catch {
      toast.error('Unable to copy number on this browser.');
    }
  };

  if (loading) {
    return <LoadingSkeleton lines={4} height="1.25rem" />;
  }

  if (error) {
    return (
      <StateMessage
        variant="error"
        title="Unable to load driver directory"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  return (
    <section className="cs-card p-3 p-md-4" aria-labelledby="driver-dir-heading">
      <div className="mb-3">
        <div className="d-flex align-items-center gap-2">
          <UserCheck size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
          <h2 id="driver-dir-heading" className="h5 fw-bold mb-0">
            Approved Driver Directory
          </h2>
        </div>
        <p className="small cs-text-muted mb-0 mt-1">
          Displays administrator-approved drivers, their assigned shuttle, and verified contact
          numbers only when explicitly approved.
        </p>
      </div>

      {drivers.length === 0 ? (
        <StateMessage
          variant="empty"
          title="No approved drivers available"
          message="Approved driver assignments will appear here once configured by an administrator."
        />
      ) : (
        <div className="row g-3">
          {drivers.map((driver) => (
            <div key={driver._id} className="col-md-6">
              <article
                className="p-3 rounded border h-100 d-flex flex-column justify-content-between gap-3"
                style={{
                  backgroundColor: 'var(--cs-surface-subtle)',
                  borderColor: 'var(--cs-border)',
                }}
              >
                <div>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                    <h3 className="h6 fw-bold mb-0">{driver.name}</h3>
                    <StatusBadge
                      status={driver.shuttle?.serviceState || 'IDLE'}
                      labelOverride={driver.shuttle?.serviceState || 'UNASSIGNED'}
                    />
                  </div>

                  <div className="small d-flex flex-column gap-1">
                    <div className="d-flex align-items-center gap-2">
                      <Bus size={15} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                      <span>
                        <strong>Shuttle:</strong>{' '}
                        {driver.shuttle
                          ? `${driver.shuttle.busNumber} (${driver.shuttle.plateNumber})`
                          : 'Not assigned'}
                      </span>
                    </div>
                    <div>
                      <strong>Route:</strong>{' '}
                      {driver.route ? `${driver.route.code} — ${driver.route.name}` : 'Unassigned'}
                    </div>
                    {driver.shuttle?.occupancy && (
                      <div className="mt-1">
                        <StatusBadge status={driver.shuttle.occupancy} />
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-top" style={{ borderColor: 'var(--cs-border)' }}>
                  {driver.contactAvailable && driver.phone ? (
                    <div className="d-flex flex-wrap gap-2">
                      <a
                        href={`tel:${driver.phone}`}
                        className="btn btn-sm cs-btn-primary cs-btn-touch px-3"
                      >
                        <PhoneCall size={15} aria-hidden="true" />
                        <span>Call {driver.phone}</span>
                      </a>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary cs-btn-touch px-3"
                        onClick={() => handleCopyPhone(driver.phone, driver.name)}
                      >
                        <Copy size={15} aria-hidden="true" />
                        <span>Copy</span>
                      </button>
                    </div>
                  ) : (
                    <div className="small cs-text-muted d-flex align-items-center gap-2">
                      <ShieldAlert size={15} aria-hidden="true" />
                      <span>Contact number not shared or pending admin approval.</span>
                    </div>
                  )}
                </div>
              </article>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
