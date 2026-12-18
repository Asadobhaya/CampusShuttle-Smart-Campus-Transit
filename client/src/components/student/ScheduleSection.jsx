import { useMemo, useState } from 'react';
import { Calendar, Clock, Filter, RotateCcw } from 'lucide-react';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';

export default function ScheduleSection({
  schedules = [],
  routes = [],
  stops = [],
  loading,
  error,
  onRetry,
}) {
  const [shiftFilter, setShiftFilter] = useState('ALL'); // ALL | MORNING_TO_IST | AFTERNOON_FROM_IST
  const [routeFilter, setRouteFilter] = useState('');
  const [sectorFilter, setSectorFilter] = useState('');
  const [stopFilter, setStopFilter] = useState('');
  const [timeFrom, setTimeFrom] = useState('');
  const [timeTo, setTimeTo] = useState('');
  const [sortOrder, setSortOrder] = useState('ASC');

  const sectors = useMemo(() => {
    const set = new Set();
    schedules.forEach((s) => {
      if (s.sector) set.add(s.sector);
      if (s.route?.sector) set.add(s.route.sector);
    });
    return Array.from(set).sort();
  }, [schedules]);

  const filtered = useMemo(() => {
    const list = schedules.filter((item) => {
      if (shiftFilter !== 'ALL' && item.shift !== shiftFilter) return false;
      if (routeFilter && item.route?._id !== routeFilter) return false;
      if (sectorFilter) {
        const hay = `${item.sector || ''} ${item.route?.sector || ''}`.toLowerCase();
        if (!hay.includes(sectorFilter.toLowerCase())) return false;
      }
      if (stopFilter) {
        const hasStop = (item.route?.stops || []).some(
          (st) => st.stop?._id === stopFilter || st.stop === stopFilter
        );
        if (!hasStop) return false;
      }
      if (timeFrom && item.departureTime < timeFrom) return false;
      if (timeTo && item.departureTime > timeTo) return false;
      return true;
    });

    return [...list].sort((a, b) =>
      sortOrder === 'ASC'
        ? a.departureTime.localeCompare(b.departureTime)
        : b.departureTime.localeCompare(a.departureTime)
    );
  }, [schedules, shiftFilter, routeFilter, sectorFilter, stopFilter, timeFrom, timeTo, sortOrder]);

  const resetFilters = () => {
    setShiftFilter('ALL');
    setRouteFilter('');
    setSectorFilter('');
    setStopFilter('');
    setTimeFrom('');
    setTimeTo('');
    setSortOrder('ASC');
  };

  if (loading) {
    return <LoadingSkeleton lines={5} height="1.25rem" />;
  }

  if (error) {
    return (
      <StateMessage
        variant="error"
        title="Unable to load shuttle schedules"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  return (
    <section className="cs-card p-3 p-md-4" aria-labelledby="schedules-heading">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <div className="d-flex align-items-center gap-2">
            <Calendar size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="schedules-heading" className="h5 fw-bold mb-0">
              Morning &amp; Afternoon Shift Schedules
            </h2>
          </div>
          <p className="small cs-text-muted mb-0 mt-1">
            Filter sample &ldquo;To IST&rdquo; and &ldquo;From IST&rdquo; departures by corridor,
            sector, stop, or departure window.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-sm btn-outline-secondary cs-btn-touch px-3"
          onClick={resetFilters}
        >
          <RotateCcw size={15} aria-hidden="true" />
          <span>Reset Filters</span>
        </button>
      </div>

      {/* Shift Tabs */}
      <div className="cs-tab-strip mb-3" role="group" aria-label="Filter by shift direction">
        {[
          { key: 'ALL', label: 'All Shifts' },
          { key: 'MORNING_TO_IST', label: 'Morning — To IST' },
          { key: 'AFTERNOON_FROM_IST', label: 'Afternoon — From IST' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`cs-tab-btn ${shiftFilter === tab.key ? 'active' : ''}`}
            onClick={() => setShiftFilter(tab.key)}
            aria-pressed={shiftFilter === tab.key}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters Grid */}
      <div className="row g-2 mb-3">
        <div className="col-sm-6 col-md-4 col-lg-2">
          <label htmlFor="sched-route-filter" className="form-label small fw-semibold mb-1">
            Route
          </label>
          <select
            id="sched-route-filter"
            className="form-select"
            value={routeFilter}
            onChange={(e) => setRouteFilter(e.target.value)}
          >
            <option value="">All Routes</option>
            {routes.map((r) => (
              <option key={r._id} value={r._id}>
                {r.code} — {r.name}
              </option>
            ))}
          </select>
        </div>

        <div className="col-sm-6 col-md-4 col-lg-2">
          <label htmlFor="sched-sector-filter" className="form-label small fw-semibold mb-1">
            Sector / Corridor
          </label>
          <select
            id="sched-sector-filter"
            className="form-select"
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
          >
            <option value="">All Sectors</option>
            {sectors.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>
        </div>

        <div className="col-sm-6 col-md-4 col-lg-2">
          <label htmlFor="sched-stop-filter" className="form-label small fw-semibold mb-1">
            Stop Served
          </label>
          <select
            id="sched-stop-filter"
            className="form-select"
            value={stopFilter}
            onChange={(e) => setStopFilter(e.target.value)}
          >
            <option value="">Any Stop</option>
            {stops.map((st) => (
              <option key={st._id} value={st._id}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        <div className="col-6 col-md-4 col-lg-2">
          <label htmlFor="sched-time-from" className="form-label small fw-semibold mb-1">
            From Time
          </label>
          <input
            id="sched-time-from"
            type="time"
            className="form-control"
            value={timeFrom}
            onChange={(e) => setTimeFrom(e.target.value)}
          />
        </div>

        <div className="col-6 col-md-4 col-lg-2">
          <label htmlFor="sched-time-to" className="form-label small fw-semibold mb-1">
            To Time
          </label>
          <input
            id="sched-time-to"
            type="time"
            className="form-control"
            value={timeTo}
            onChange={(e) => setTimeTo(e.target.value)}
          />
        </div>

        <div className="col-sm-6 col-md-4 col-lg-2">
          <label htmlFor="sched-sort" className="form-label small fw-semibold mb-1">
            Sort Departure
          </label>
          <select
            id="sched-sort"
            className="form-select"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="ASC">Earliest First</option>
            <option value="DESC">Latest First</option>
          </select>
        </div>
      </div>

      <div className="d-flex align-items-center justify-content-between small cs-text-muted mb-2">
        <span className="d-inline-flex align-items-center gap-1">
          <Filter size={14} aria-hidden="true" />
          Showing {filtered.length} of {schedules.length} configured departures
        </span>
        {(timeFrom || timeTo) && (
          <button
            type="button"
            className="btn btn-link btn-sm p-0"
            onClick={() => {
              setTimeFrom('');
              setTimeTo('');
            }}
          >
            Clear time filter
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <StateMessage
          variant="empty"
          title="No matching schedules"
          message="Try clearing one of your route, stop, or time filters to view available shifts."
        />
      ) : (
        <>
          {/* Desktop Timetable */}
          <div className="table-responsive d-none d-md-block">
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col">Shift</th>
                  <th scope="col">Departure</th>
                  <th scope="col">Est. Arrival</th>
                  <th scope="col">Route</th>
                  <th scope="col">Shuttle</th>
                  <th scope="col">Days</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <StatusBadge
                        status={item.shift === 'AFTERNOON_FROM_IST' ? 'INFO' : 'ACTIVE'}
                        labelOverride={
                          item.shift === 'AFTERNOON_FROM_IST' ? 'From IST' : 'To IST'
                        }
                      />
                    </td>
                    <td className="fw-bold">{item.departureTime}</td>
                    <td>{item.arrivalTime}</td>
                    <td>
                      <div className="fw-semibold">{item.route?.name || 'Route'}</div>
                      <div className="small cs-text-muted">
                        {item.route?.code} • {item.sector || item.route?.sector}
                      </div>
                    </td>
                    <td>
                      {item.shuttle ? (
                        <div>
                          <div className="fw-semibold">{item.shuttle.busNumber}</div>
                          <div className="small cs-text-muted">{item.shuttle.plateNumber}</div>
                        </div>
                      ) : (
                        <span className="cs-text-muted small">TBA</span>
                      )}
                    </td>
                    <td className="small cs-text-muted">
                      {(item.daysOfWeek || []).join(', ') || 'Mon–Fri'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Cards */}
          <div className="d-md-none d-flex flex-column gap-2">
            {filtered.map((item) => (
              <article
                key={item._id}
                className="p-3 rounded border"
                style={{
                  backgroundColor: 'var(--cs-surface-subtle)',
                  borderColor: 'var(--cs-border)',
                }}
              >
                <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                  <span className="fw-bold fs-5 d-inline-flex align-items-center gap-1">
                    <Clock size={16} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                    {item.departureTime} → {item.arrivalTime}
                  </span>
                  <StatusBadge
                    status={item.shift === 'AFTERNOON_FROM_IST' ? 'INFO' : 'ACTIVE'}
                    labelOverride={item.shift === 'AFTERNOON_FROM_IST' ? 'From IST' : 'To IST'}
                  />
                </div>
                <div className="fw-semibold small">{item.route?.name}</div>
                <div className="small cs-text-muted">
                  {item.route?.code} • Shuttle {item.shuttle?.busNumber || 'TBA'}
                </div>
                {item.notes && <div className="small cs-text-muted mt-1">{item.notes}</div>}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
