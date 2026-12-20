import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Armchair,
  CheckCircle2,
  CreditCard,
  Receipt,
  RefreshCw,
  Ticket,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useSocket } from '../../context/SocketContext';
import { transitService } from '../../services/transitService';
import { extractApiError } from '../../services/api';
import { getRouteOrderedStops } from '../../utils/transitUtils';
import ConfirmDialog from '../ui/ConfirmDialog';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';
import InvoiceModal from './InvoiceModal';

const PAYMENT_OPTIONS = [
  { id: 'EASYPAISA', label: 'EasyPaisa Mobile Wallet' },
  { id: 'JAZZCASH', label: 'JazzCash Mobile Account' },
  { id: 'CARD', label: 'Debit / Credit Card' },
  { id: 'CAMPUS_WALLET', label: 'IST Campus Fee Wallet' },
];

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function SeatBookingPanel({
  routes = [],
  shuttles = [],
  schedules = [],
  selectedRouteId,
}) {
  const { socket } = useSocket();
  const [routeId, setRouteId] = useState(selectedRouteId || routes[0]?._id || '');
  const [shuttleId, setShuttleId] = useState('');
  const [stopId, setStopId] = useState('');
  const [scheduleId, setScheduleId] = useState('');
  const [travelDate, setTravelDate] = useState(getTodayIso);
  const [pickedSeat, setPickedSeat] = useState(null);

  const [availability, setAvailability] = useState({
    loading: false,
    capacity: 40,
    farePkr: 150,
    occupancy: 'EMPTY',
    isMarkedFullToday: false,
    bookedSeats: [],
    error: null,
  });
  const [myBookings, setMyBookings] = useState({ loading: true, items: [], error: null });
  const [reserving, setReserving] = useState(false);

  // Payment checkout & Invoice modal state
  const [payingBooking, setPayingBooking] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('EASYPAISA');
  const [accountHint, setAccountHint] = useState('');
  const [payingBusy, setPayingBusy] = useState(false);

  const [activeInvoice, setActiveInvoice] = useState(null);
  const [cancellingBooking, setCancellingBooking] = useState(null);
  const [cancellingBusy, setCancellingBusy] = useState(false);

  const activeRoute = useMemo(
    () => routes.find((r) => r._id === routeId) || routes[0] || null,
    [routes, routeId]
  );

  const orderedStops = useMemo(() => getRouteOrderedStops(activeRoute), [activeRoute]);

  const routeShuttles = useMemo(() => {
    const matched = shuttles.filter(
      (s) => (s.assignedRoute?._id || s.assignedRoute) === activeRoute?._id
    );
    return matched.length > 0 ? matched : shuttles;
  }, [shuttles, activeRoute]);

  const activeShuttle = useMemo(
    () => routeShuttles.find((s) => s._id === shuttleId) || routeShuttles[0] || null,
    [routeShuttles, shuttleId]
  );

  const routeSchedules = useMemo(
    () => schedules.filter((sc) => (sc.route?._id || sc.route) === activeRoute?._id),
    [schedules, activeRoute]
  );

  useEffect(() => {
    if (routeId && routes.some((r) => r._id === routeId)) return;
    if (selectedRouteId && routes.some((r) => r._id === selectedRouteId)) {
      setRouteId(selectedRouteId);
    } else if (routes[0]?._id) {
      setRouteId(routes[0]._id);
    }
  }, [selectedRouteId, routes, routeId]);

  useEffect(() => {
    if (orderedStops.length > 0 && !orderedStops.some((e) => e.stop?._id === stopId)) {
      setStopId(orderedStops[0].stop._id);
    }
  }, [orderedStops, stopId]);

  useEffect(() => {
    if (routeShuttles.length > 0 && !routeShuttles.some((s) => s._id === shuttleId)) {
      setShuttleId(routeShuttles[0]._id);
    }
  }, [routeShuttles, shuttleId]);

  const loadAvailability = useCallback(async () => {
    if (!activeShuttle?._id || !travelDate) return;
    setAvailability((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await transitService.getSeatAvailability(activeShuttle._id, travelDate);
      setAvailability({
        loading: false,
        capacity: res.capacity || 40,
        farePkr: res.farePkr || 150,
        occupancy: res.occupancy || 'EMPTY',
        isMarkedFullToday: Boolean(res.isMarkedFullToday),
        bookedSeats: res.bookedSeats || [],
        error: null,
      });
    } catch (err) {
      setAvailability((prev) => ({
        ...prev,
        loading: false,
        error: extractApiError(err, 'Unable to load seat availability.'),
      }));
    }
  }, [activeShuttle?._id, travelDate]);

  const loadMyBookings = useCallback(async () => {
    setMyBookings((prev) => ({ ...prev, loading: prev.items.length === 0, error: null }));
    try {
      const res = await transitService.getMyBookings();
      setMyBookings({ loading: false, items: res.bookings || [], error: null });
    } catch (err) {
      setMyBookings((prev) => ({
        loading: false,
        items: prev.items,
        error: extractApiError(err, 'Unable to load your bookings.'),
      }));
    }
  }, []);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  useEffect(() => {
    loadMyBookings();
  }, [loadMyBookings]);

  useEffect(() => {
    if (!socket) return undefined;
    const onBookingChanged = () => {
      loadAvailability();
    };
    const onOccupancyUpdated = (payload) => {
      if (!payload?.isOfficial) return;
      if (String(payload.shuttleId) === String(activeShuttle?._id)) {
        const isFullNow = payload.occupancy === 'FULL' && travelDate === getTodayIso();
        setAvailability((prev) => ({
          ...prev,
          occupancy: payload.occupancy,
          isMarkedFullToday: isFullNow,
        }));
        if (isFullNow) {
          setPickedSeat(null);
        }
      }
    };
    socket.on('booking:changed', onBookingChanged);
    socket.on('occupancy:updated', onOccupancyUpdated);
    return () => {
      socket.off('booking:changed', onBookingChanged);
      socket.off('occupancy:updated', onOccupancyUpdated);
    };
  }, [socket, loadAvailability, activeShuttle?._id, travelDate]);

  const isFullForSelectedDate =
    Boolean(availability.isMarkedFullToday) ||
    (travelDate === getTodayIso() &&
      (availability.occupancy === 'FULL' || activeShuttle?.occupancy === 'FULL'));

  const bookedSeatMap = useMemo(() => {
    const map = new Map();
    availability.bookedSeats.forEach((b) => map.set(b.seatNumber, b));
    return map;
  }, [availability.bookedSeats]);

  const seatRows = useMemo(() => {
    const rows = [];
    const total = availability.capacity || 40;
    for (let s = 1; s <= total; s += 4) {
      rows.push([s, s + 1 <= total ? s + 1 : null, s + 2 <= total ? s + 2 : null, s + 3 <= total ? s + 3 : null]);
    }
    return rows;
  }, [availability.capacity]);

  const handleReserveSeat = async () => {
    if (!activeRoute?._id || !activeShuttle?._id || !stopId || !pickedSeat) {
      toast.error('Select route, shuttle, stop, and an available seat first.');
      return;
    }
    setReserving(true);
    try {
      const res = await transitService.createBooking({
        routeId: activeRoute._id,
        shuttleId: activeShuttle._id,
        boardingStopId: stopId,
        scheduleId: scheduleId || undefined,
        travelDate,
        seatNumber: pickedSeat,
      });
      toast.success(res.message || `Seat #${pickedSeat} reserved!`);
      setPickedSeat(null);
      await Promise.all([loadAvailability(), loadMyBookings()]);
      if (res.booking) {
        setPayingBooking(res.booking);
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Could not reserve seat.'));
      await loadAvailability();
    } finally {
      setReserving(false);
    }
  };

  const handlePayAndIssueInvoice = async (e) => {
    e.preventDefault();
    if (!payingBooking?._id) return;
    setPayingBusy(true);
    try {
      const res = await transitService.payForBooking(payingBooking._id, {
        paymentMethod,
        accountHint: accountHint.trim() || undefined,
      });
      toast.success(res.message || 'Payment confirmed and invoice issued!');
      setPayingBooking(null);
      setAccountHint('');
      await Promise.all([loadAvailability(), loadMyBookings()]);
      if (res.invoice) {
        setActiveInvoice(res.invoice);
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Payment failed.'));
    } finally {
      setPayingBusy(false);
    }
  };

  const handleOpenInvoice = async (bookingId) => {
    try {
      const res = await transitService.getBookingInvoice(bookingId);
      setActiveInvoice(res.invoice);
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to load invoice.'));
    }
  };

  const handleCancelBooking = async () => {
    if (!cancellingBooking?._id) return;
    setCancellingBusy(true);
    try {
      const res = await transitService.cancelBooking(cancellingBooking._id);
      toast.success(res.message || 'Booking cancelled.');
      setCancellingBooking(null);
      await Promise.all([loadAvailability(), loadMyBookings()]);
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to cancel booking.'));
    } finally {
      setCancellingBusy(false);
    }
  };

  return (
    <div className="row g-3">
      {/* Left: Seat Selection & Reservation */}
      <div className="col-lg-7">
        <section className="cs-card p-3 p-md-4 h-100" aria-labelledby="seat-booking-heading">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div className="d-flex align-items-center gap-2">
              <Ticket size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
              <h2 id="seat-booking-heading" className="h5 fw-bold mb-0">
                Book Your Shuttle Seat
              </h2>
            </div>
            <span className="cs-status-badge cs-badge-info">
              Fare: PKR {availability.farePkr} / Seat
            </span>
          </div>

          <div className="row g-2 mb-3">
            <div className="col-md-6">
              <label htmlFor="bk-route" className="form-label small fw-semibold mb-1">
                Corridor Route
              </label>
              <select
                id="bk-route"
                className="form-select"
                value={activeRoute?._id || ''}
                onChange={(e) => {
                  setRouteId(e.target.value);
                  setPickedSeat(null);
                }}
              >
                {routes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.code} — {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-6">
              <label htmlFor="bk-shuttle" className="form-label small fw-semibold mb-1">
                Shuttle
              </label>
              <select
                id="bk-shuttle"
                className="form-select"
                value={activeShuttle?._id || ''}
                onChange={(e) => {
                  setShuttleId(e.target.value);
                  setPickedSeat(null);
                }}
              >
                {routeShuttles.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.busNumber} ({s.capacity} seats)
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label htmlFor="bk-date" className="form-label small fw-semibold mb-1">
                Travel Date
              </label>
              <input
                id="bk-date"
                type="date"
                className="form-control"
                min={getTodayIso()}
                value={travelDate}
                onChange={(e) => {
                  setTravelDate(e.target.value);
                  setPickedSeat(null);
                }}
              />
            </div>

            <div className="col-md-4">
              <label htmlFor="bk-stop" className="form-label small fw-semibold mb-1">
                Boarding Stop
              </label>
              <select
                id="bk-stop"
                className="form-select"
                value={stopId}
                onChange={(e) => setStopId(e.target.value)}
              >
                {orderedStops.map((e) => (
                  <option key={e.stop._id} value={e.stop._id}>
                    {e.sequence}. {e.stop.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label htmlFor="bk-shift" className="form-label small fw-semibold mb-1">
                Shift (Optional)
              </label>
              <select
                id="bk-shift"
                className="form-select"
                value={scheduleId}
                onChange={(e) => setScheduleId(e.target.value)}
              >
                <option value="">Any Shift</option>
                {routeSchedules.map((sc) => (
                  <option key={sc._id} value={sc._id}>
                    {sc.departureTime}
                    {sc.shift ? ` (${sc.shift.replace(/_/g, ' ')})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live FULL Capacity Lock Banner */}
          {isFullForSelectedDate && (
            <div
              className="alert alert-danger d-flex align-items-start gap-2 small mb-3"
              role="alert"
            >
              <AlertTriangle size={18} className="flex-shrink-0 mt-1" aria-hidden="true" />
              <div>
                <strong>Seat booking paused for today:</strong> Shuttle{' '}
                <strong>{activeShuttle?.busNumber}</strong> is currently marked{' '}
                <strong>FULL</strong> by the driver. Choose another shuttle or pick a future travel date.
              </div>
            </div>
          )}

          {/* Interactive Bus Cabin Seat Grid */}
          {availability.loading ? (
            <LoadingSkeleton lines={5} />
          ) : availability.error ? (
            <StateMessage
              variant="error"
              title="Seat map unavailable"
              message={availability.error}
              onRetry={loadAvailability}
            />
          ) : (
            <div className="cs-bus-cabin mb-3">
              <div className="cs-bus-front-bar">
                <span>FRONT • DRIVER CABIN</span>
                <span>{activeShuttle?.busNumber || 'SHUTTLE'}</span>
              </div>

              {seatRows.map((row, rIdx) => (
                <div key={rIdx} className="cs-seat-row">
                  {row.slice(0, 2).map((seatNum, idx) =>
                    seatNum ? (
                      <SeatButton
                        key={seatNum}
                        seatNum={seatNum}
                        booked={bookedSeatMap.get(seatNum)}
                        isSelected={pickedSeat === seatNum}
                        lockedFull={isFullForSelectedDate}
                        onPick={() => setPickedSeat(pickedSeat === seatNum ? null : seatNum)}
                      />
                    ) : (
                      <span key={`empty-l-${idx}`} />
                    )
                  )}
                  <div className="text-center small cs-text-muted" style={{ fontSize: '0.68rem' }}>
                    {rIdx === 0 ? 'AISLE' : ''}
                  </div>
                  {row.slice(2, 4).map((seatNum, idx) =>
                    seatNum ? (
                      <SeatButton
                        key={seatNum}
                        seatNum={seatNum}
                        booked={bookedSeatMap.get(seatNum)}
                        isSelected={pickedSeat === seatNum}
                        lockedFull={isFullForSelectedDate}
                        onPick={() => setPickedSeat(pickedSeat === seatNum ? null : seatNum)}
                      />
                    ) : (
                      <span key={`empty-r-${idx}`} />
                    )
                  )}
                </div>
              ))}

              <div className="d-flex flex-wrap justify-content-center gap-3 mt-3 pt-2 border-top small cs-text-muted" style={{ borderColor: 'var(--cs-border)' }}>
                <span className="d-inline-flex align-items-center gap-1">
                  <span className="rounded border d-inline-block" style={{ width: 12, height: 12, backgroundColor: 'var(--cs-surface)' }} />
                  Open
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <span className="rounded d-inline-block" style={{ width: 12, height: 12, backgroundColor: 'var(--cs-teal)' }} />
                  Selected
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <span className="rounded d-inline-block" style={{ width: 12, height: 12, backgroundColor: 'var(--cs-navy)' }} />
                  Booked
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <span className="rounded border d-inline-block" style={{ width: 12, height: 12, backgroundColor: 'var(--cs-success-bg)', borderColor: 'var(--cs-success)' }} />
                  Yours
                </span>
              </div>
            </div>
          )}

          {/* Reserve Action Bar */}
          <div
            className="p-3 rounded-3 border d-flex flex-wrap align-items-center justify-content-between gap-2"
            style={{ backgroundColor: 'var(--cs-surface-subtle)', borderColor: 'var(--cs-border)' }}
          >
            <div className="small">
              {isFullForSelectedDate ? (
                <span className="text-danger fw-semibold">
                  Shuttle is FULL today — booking is disabled.
                </span>
              ) : pickedSeat ? (
                <>
                  Selected: <strong>Seat #{pickedSeat}</strong> on{' '}
                  <strong>{activeShuttle?.busNumber}</strong> ({travelDate}) •{' '}
                  <strong>PKR {availability.farePkr}</strong>
                </>
              ) : (
                <span className="cs-text-muted">Tap any open seat above to reserve it.</span>
              )}
            </div>
            <button
              type="button"
              className="btn cs-btn-primary cs-btn-touch px-4"
              disabled={!pickedSeat || reserving || isFullForSelectedDate}
              onClick={handleReserveSeat}
            >
              <Armchair size={17} aria-hidden="true" />
              <span>{reserving ? 'Reserving...' : 'Reserve Seat & Proceed to Pay'}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Right: My Seat Bookings & Issued Invoices */}
      <div className="col-lg-5">
        <section className="cs-card p-3 p-md-4 h-100" aria-labelledby="my-bookings-heading">
          <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
            <div className="d-flex align-items-center gap-2">
              <Receipt size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
              <h2 id="my-bookings-heading" className="h5 fw-bold mb-0">
                My Bookings &amp; Invoices ({myBookings.items.length})
              </h2>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={loadMyBookings}
              aria-label="Refresh bookings"
            >
              <RefreshCw size={14} aria-hidden="true" />
            </button>
          </div>

          {myBookings.loading ? (
            <LoadingSkeleton lines={4} />
          ) : myBookings.error ? (
            <StateMessage
              variant="error"
              title="Unable to load bookings"
              message={myBookings.error}
              onRetry={loadMyBookings}
            />
          ) : myBookings.items.length === 0 ? (
            <StateMessage
              variant="empty"
              title="No seat bookings yet"
              message="Reserve a seat on the left, complete payment, and your official invoice will be issued here."
            />
          ) : (
            <div className="d-flex flex-column gap-2" style={{ maxHeight: '610px', overflowY: 'auto' }}>
              {myBookings.items.map((bk) => {
                const isPaid = bk.paymentStatus === 'PAID';
                const isCancelled = bk.bookingStatus === 'CANCELLED';
                return (
                  <div
                    key={bk._id}
                    className="p-3 rounded-3 border"
                    style={{ backgroundColor: 'var(--cs-surface-subtle)', borderColor: 'var(--cs-border)' }}
                  >
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                      <span className="fw-bold small">
                        Seat #{bk.seatNumber} • {bk.shuttle?.busNumber}
                      </span>
                      <StatusBadge
                        status={isCancelled ? 'OFFLINE' : isPaid ? 'ACTIVE' : 'WARNING'}
                        labelOverride={
                          isCancelled ? 'Cancelled' : isPaid ? 'Paid • Confirmed' : 'Reserved • Unpaid'
                        }
                      />
                    </div>
                    <div className="small cs-text-muted mb-2">
                      <div>
                        {bk.route?.code} • {bk.travelDate} • PKR {bk.farePkr}
                      </div>
                      <div>
                        Stop: {bk.boardingStop?.name} • Ref: {bk.bookingCode}
                      </div>
                      {bk.invoiceNumber && (
                        <div className="fw-semibold" style={{ color: 'var(--cs-teal)' }}>
                          Invoice: {bk.invoiceNumber}
                        </div>
                      )}
                    </div>

                    <div className="d-flex flex-wrap gap-2">
                      {!isCancelled && !isPaid && (
                        <button
                          type="button"
                          className="btn btn-sm cs-btn-primary"
                          onClick={() => setPayingBooking(bk)}
                        >
                          <CreditCard size={14} aria-hidden="true" />
                          <span>Pay &amp; Issue Invoice</span>
                        </button>
                      )}
                      {isPaid && bk.invoiceNumber && (
                        <button
                          type="button"
                          className="btn btn-sm cs-btn-primary"
                          onClick={() => handleOpenInvoice(bk._id)}
                        >
                          <Receipt size={14} aria-hidden="true" />
                          <span>View Invoice</span>
                        </button>
                      )}
                      {!isCancelled && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => setCancellingBooking(bk)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Payment Modal */}
      {payingBooking && (
        <div className="cs-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pay-modal-title">
          <div className="cs-card p-4 cs-modal-panel" style={{ maxWidth: '480px' }}>
            <div className="d-flex align-items-center gap-2 mb-2">
              <CreditCard size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
              <h3 id="pay-modal-title" className="h5 fw-bold mb-0">
                Complete Payment &amp; Issue Invoice
              </h3>
            </div>
            <p className="small cs-text-muted mb-3">
              Confirming <strong>Seat #{payingBooking.seatNumber}</strong> on{' '}
              <strong>{payingBooking.shuttle?.busNumber}</strong> ({payingBooking.travelDate}) for{' '}
              <strong>PKR {payingBooking.farePkr}</strong>.
            </p>

            <form onSubmit={handlePayAndIssueInvoice}>
              <div className="mb-3">
                <label htmlFor="pay-method" className="form-label small fw-semibold">
                  Payment Method (Academic Demo Sandbox)
                </label>
                <select
                  id="pay-method"
                  className="form-select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  {PAYMENT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-3">
                <label htmlFor="pay-hint" className="form-label small fw-semibold">
                  Account / Last 4 Digits (Optional)
                </label>
                <input
                  id="pay-hint"
                  type="text"
                  className="form-control"
                  maxLength={30}
                  placeholder="e.g. 0300-XXXX123 or *4242"
                  value={accountHint}
                  onChange={(e) => setAccountHint(e.target.value)}
                />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary cs-btn-touch px-3"
                  onClick={() => setPayingBooking(null)}
                  disabled={payingBusy}
                >
                  Pay Later
                </button>
                <button
                  type="submit"
                  className="btn cs-btn-primary cs-btn-touch px-4"
                  disabled={payingBusy}
                >
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>{payingBusy ? 'Processing...' : `Pay PKR ${payingBooking.farePkr} & Issue Invoice`}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Printable Invoice Modal */}
      <InvoiceModal
        open={Boolean(activeInvoice)}
        invoice={activeInvoice}
        onClose={() => setActiveInvoice(null)}
      />

      {/* Cancel Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(cancellingBooking)}
        title="Cancel Seat Booking?"
        message={
          cancellingBooking
            ? `Cancel Seat #${cancellingBooking.seatNumber} (${cancellingBooking.bookingCode}) for ${cancellingBooking.travelDate}?`
            : ''
        }
        confirmLabel="Cancel Booking"
        confirmVariant="danger"
        loading={cancellingBusy}
        onConfirm={handleCancelBooking}
        onCancel={() => setCancellingBooking(null)}
      />
    </div>
  );
}

function SeatButton({ seatNum, booked, isSelected, lockedFull, onPick }) {
  const isMine = Boolean(booked?.isMine);
  const isTaken = Boolean(booked) && !isMine;
  const isDisabled = Boolean(booked) || Boolean(lockedFull);

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={onPick}
      className={`cs-seat-btn ${isSelected ? 'selected' : ''} ${isTaken ? 'taken' : ''} ${isMine ? 'mine' : ''}`}
      style={lockedFull && !booked ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
      aria-label={`Seat ${seatNum} ${isMine ? '(Your booking)' : isTaken ? '(Booked)' : lockedFull ? '(Unavailable - Bus Full)' : '(Available)'}`}
      aria-pressed={isSelected}
    >
      {seatNum}
    </button>
  );
}
