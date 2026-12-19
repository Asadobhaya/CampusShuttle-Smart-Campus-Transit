import { useEffect, useRef } from 'react';
import { CheckCircle2, Printer, Receipt, X } from 'lucide-react';
import { SITE_CONFIG } from '../../siteConfig';
import { formatDateTime } from '../../utils/transitUtils';

export default function InvoiceModal({ open, invoice, onClose }) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    closeBtnRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !invoice) return null;

  return (
    <div
      className="cs-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-modal-title"
    >
      <div
        className="cs-card p-4 p-md-5 cs-modal-panel cs-invoice-printable"
        style={{ maxWidth: '640px', maxHeight: '92vh', overflowY: 'auto' }}
      >
        {/* Header */}
        <div className="d-flex align-items-start justify-content-between gap-3 pb-3 mb-3 border-bottom" style={{ borderColor: 'var(--cs-border)' }}>
          <div className="d-flex align-items-center gap-3">
            <img
              src={SITE_CONFIG.brand.logoPath}
              alt=""
              className="rounded-3 flex-shrink-0 cs-brand-logo"
            />
            <div>
              <div className="d-flex align-items-center gap-2">
                <h2 id="invoice-modal-title" className="h5 fw-bold mb-0">
                  Transport Seat Invoice
                </h2>
                <span className="cs-status-badge cs-badge-success">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  <span>PAID</span>
                </span>
              </div>
              <div className="small cs-text-muted">
                {SITE_CONFIG.brand.name} • {SITE_CONFIG.brand.footerText}
              </div>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-sm btn-outline-secondary cs-icon-btn cs-no-print"
            onClick={onClose}
            aria-label="Close invoice"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Invoice Meta */}
        <div className="row g-2 mb-3 small">
          <div className="col-sm-6">
            <div className="p-2 px-3 rounded-3" style={{ backgroundColor: 'var(--cs-surface-subtle)' }}>
              <div className="cs-text-muted">Invoice Number</div>
              <div className="fw-bold">{invoice.invoiceNumber}</div>
              <div className="cs-text-muted mt-1">Booking Code: {invoice.bookingCode}</div>
            </div>
          </div>
          <div className="col-sm-6">
            <div className="p-2 px-3 rounded-3" style={{ backgroundColor: 'var(--cs-surface-subtle)' }}>
              <div className="cs-text-muted">Issued Date &amp; Time</div>
              <div className="fw-bold">{formatDateTime(invoice.issuedAt)}</div>
              <div className="cs-text-muted mt-1">Txn Ref: {invoice.transactionRef}</div>
            </div>
          </div>
        </div>

        {/* Student & Journey Info */}
        <div className="row g-3 mb-3 small">
          <div className="col-sm-6">
            <div className="fw-bold text-uppercase cs-text-muted mb-1" style={{ fontSize: '0.72rem' }}>
              Billed To (Student)
            </div>
            <div className="fw-semibold">{invoice.student?.name}</div>
            <div className="cs-text-muted">{invoice.student?.email}</div>
            <div className="cs-text-muted">Reg. No: {invoice.student?.registrationNumber || 'N/A'}</div>
          </div>
          <div className="col-sm-6">
            <div className="fw-bold text-uppercase cs-text-muted mb-1" style={{ fontSize: '0.72rem' }}>
              Trip &amp; Seat Assignment
            </div>
            <div className="fw-semibold">
              {invoice.route?.code} — {invoice.route?.name}
            </div>
            <div className="cs-text-muted">
              Shuttle: <strong>{invoice.shuttle?.busNumber}</strong> ({invoice.shuttle?.plateNumber}) •{' '}
              <strong>Seat #{invoice.seatNumber}</strong>
            </div>
            <div className="cs-text-muted">
              Boarding: {invoice.boardingStop?.name} • Date: <strong>{invoice.travelDate}</strong>
              {invoice.schedule?.departureTime ? ` (${invoice.schedule.departureTime})` : ''}
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="table-responsive mb-3">
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Description</th>
                <th scope="col">Payment Method</th>
                <th scope="col" className="text-end">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  Shuttle Seat Reservation (Seat #{invoice.seatNumber}, {invoice.travelDate})
                </td>
                <td>
                  {invoice.paymentMethod}
                  {invoice.payerAccountHint ? ` (${invoice.payerAccountHint})` : ''}
                </td>
                <td className="text-end fw-semibold">
                  {invoice.currency} {invoice.farePkr}
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="text-end fw-bold">
                  Total Paid
                </td>
                <td className="text-end fw-bold fs-6" style={{ color: 'var(--cs-teal)' }}>
                  {invoice.currency} {invoice.farePkr}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top cs-no-print" style={{ borderColor: 'var(--cs-border)' }}>
          <span className="small cs-text-muted d-inline-flex align-items-center gap-1">
            <Receipt size={14} aria-hidden="true" />
            <span>Saved in your CampusShuttle account history.</span>
          </span>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary cs-btn-touch px-3"
              onClick={onClose}
            >
              Close
            </button>
            <button
              type="button"
              className="btn cs-btn-primary cs-btn-touch px-4"
              onClick={() => window.print()}
            >
              <Printer size={16} aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
