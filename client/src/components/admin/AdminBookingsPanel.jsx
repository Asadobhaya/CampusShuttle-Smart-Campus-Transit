import { useCallback, useEffect, useMemo, useState } from 'react';
import { Receipt, RefreshCw, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { transitService } from '../../services/transitService';
import { extractApiError } from '../../services/api';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';
import InvoiceModal from '../student/InvoiceModal';

export default function AdminBookingsPanel() {
  const [state, setState] = useState({ loading: true, items: [], error: null });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [activeInvoice, setActiveInvoice] = useState(null);

  const loadBookings = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: prev.items.length === 0, error: null }));
    try {
      const res = await transitService.getAllBookings();
      setState({ loading: false, items: res.bookings || [], error: null });
    } catch (err) {
      setState({
        loading: false,
        items: [],
        error: extractApiError(err, 'Unable to load bookings.'),
      });
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const paidRevenue = useMemo(
    () =>
      state.items
        .filter((b) => b.paymentStatus === 'PAID')
        .reduce((sum, b) => sum + (b.farePkr || 0), 0),
    [state.items]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.items.filter((b) => {
      if (statusFilter === 'PAID' && b.paymentStatus !== 'PAID') return false;
      if (statusFilter === 'UNPAID' && (b.paymentStatus !== 'UNPAID' || b.bookingStatus === 'CANCELLED')) {
        return false;
      }
      if (statusFilter === 'CANCELLED' && b.bookingStatus !== 'CANCELLED') return false;
      if (!q) return true;
      return (
        b.bookingCode?.toLowerCase().includes(q) ||
        b.invoiceNumber?.toLowerCase().includes(q) ||
        b.student?.name?.toLowerCase().includes(q) ||
        b.student?.email?.toLowerCase().includes(q)
      );
    });
  }, [state.items, statusFilter, query]);

  const openInvoice = async (bookingId) => {
    try {
      const res = await transitService.getBookingInvoice(bookingId);
      setActiveInvoice(res.invoice);
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to load invoice.'));
    }
  };

  if (state.loading) return <LoadingSkeleton lines={6} />;
  if (state.error) {
    return (
      <StateMessage
        variant="error"
        title="Unable to load seat bookings"
        message={state.error}
        onRetry={loadBookings}
      />
    );
  }

  return (
    <section className="cs-card p-3 p-md-4" aria-labelledby="admin-bookings-heading">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <div className="d-flex align-items-center gap-2">
            <Receipt size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="admin-bookings-heading" className="h5 fw-bold mb-0">
              Seat Bookings &amp; Issued Invoices ({state.items.length})
            </h2>
          </div>
          <div className="small cs-text-muted mt-1">
            Confirmed Paid Revenue: <strong style={{ color: 'var(--cs-teal)' }}>PKR {paidRevenue}</strong>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-sm btn-outline-secondary cs-btn-touch px-3"
          onClick={loadBookings}
        >
          <RefreshCw size={15} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-2 mb-3">
        <div className="cs-tab-strip cs-bookings-filter mb-0">
          {['ALL', 'PAID', 'UNPAID', 'CANCELLED'].map((st) => (
            <button
              key={st}
              type="button"
              className={`cs-tab-btn ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="input-group cs-search-wrap w-100" style={{ maxWidth: '340px' }}>
          <span className="input-group-text">
            <Search size={15} aria-hidden="true" />
          </span>
          <input
            type="search"
            className="form-control"
            placeholder="Search student, invoice, booking..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search bookings"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <StateMessage
          variant="empty"
          title="No matching seat bookings"
          message="Student seat reservations and paid invoices will appear here."
        />
      ) : (
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Booking / Invoice</th>
                <th scope="col">Student</th>
                <th scope="col">Route &amp; Seat</th>
                <th scope="col">Payment</th>
                <th scope="col" className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => (
                <tr key={b._id}>
                  <td className="small">
                    <div className="fw-bold">{b.bookingCode}</div>
                    <div className="cs-text-muted">{b.invoiceNumber || 'Invoice pending payment'}</div>
                  </td>
                  <td className="small">
                    <div className="fw-semibold">{b.student?.name}</div>
                    <div className="cs-text-muted">{b.student?.email}</div>
                  </td>
                  <td className="small">
                    <div>
                      {b.route?.code} • <strong>Seat #{b.seatNumber}</strong> ({b.shuttle?.busNumber})
                    </div>
                    <div className="cs-text-muted">{b.travelDate} • {b.boardingStop?.name}</div>
                  </td>
                  <td>
                    <StatusBadge
                      status={b.bookingStatus === 'CANCELLED' ? 'OFFLINE' : b.paymentStatus === 'PAID' ? 'ACTIVE' : 'WARNING'}
                      labelOverride={
                        b.bookingStatus === 'CANCELLED'
                          ? 'Cancelled'
                          : b.paymentStatus === 'PAID'
                          ? `PAID (PKR ${b.farePkr})`
                          : 'UNPAID'
                      }
                    />
                  </td>
                  <td className="text-end">
                    {b.paymentStatus === 'PAID' && b.invoiceNumber ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => openInvoice(b._id)}
                      >
                        <Receipt size={14} className="me-1" aria-hidden="true" />
                        Invoice
                      </button>
                    ) : (
                      <span className="small cs-text-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <InvoiceModal
        open={Boolean(activeInvoice)}
        invoice={activeInvoice}
        onClose={() => setActiveInvoice(null)}
      />
    </section>
  );
}
