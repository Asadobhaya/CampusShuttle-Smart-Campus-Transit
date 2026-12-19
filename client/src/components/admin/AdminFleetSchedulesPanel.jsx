import { useMemo, useState } from 'react';
import { Bus, Calendar, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { extractApiError } from '../../services/api';
import ConfirmDialog from '../ui/ConfirmDialog';
import StatusBadge from '../ui/StatusBadge';

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

const EMPTY_SHUTTLE_FORM = {
  busNumber: '',
  plateNumber: '',
  capacity: 40,
  assignedDriver: '',
  assignedRoute: '',
  serviceState: 'IDLE',
  isActive: true,
};

const EMPTY_SCHEDULE_FORM = {
  route: '',
  shuttle: '',
  shift: 'MORNING_TO_IST',
  departureTime: '07:30',
  arrivalTime: '08:10',
  daysOfWeek: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
  sector: '',
  notes: '',
  isActive: true,
};

export default function AdminFleetSchedulesPanel({
  shuttles = [],
  schedules = [],
  routes = [],
  users = [],
  onChanged,
}) {
  const approvedDrivers = useMemo(
    () => users.filter((u) => u.role === 'DRIVER' && u.driverApprovalStatus === 'APPROVED'),
    [users]
  );

  // Shuttles
  const [editingShuttleId, setEditingShuttleId] = useState(null);
  const [shuttleForm, setShuttleForm] = useState(EMPTY_SHUTTLE_FORM);
  const [savingShuttle, setSavingShuttle] = useState(false);
  const [deletingShuttle, setDeletingShuttle] = useState(null);

  // Schedules
  const [editingScheduleId, setEditingScheduleId] = useState(null);
  const [scheduleForm, setScheduleForm] = useState(EMPTY_SCHEDULE_FORM);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [deletingSchedule, setDeletingSchedule] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const handleEditShuttle = (sh) => {
    setEditingShuttleId(sh._id);
    setShuttleForm({
      busNumber: sh.busNumber || '',
      plateNumber: sh.plateNumber || '',
      capacity: sh.capacity || 40,
      assignedDriver: sh.assignedDriver?._id || sh.assignedDriver || '',
      assignedRoute: sh.assignedRoute?._id || sh.assignedRoute || '',
      serviceState: sh.serviceState || 'IDLE',
      isActive: sh.isActive !== false,
    });
  };

  const resetShuttleForm = () => {
    setEditingShuttleId(null);
    setShuttleForm(EMPTY_SHUTTLE_FORM);
  };

  const handleSaveShuttle = async (e) => {
    e.preventDefault();
    setSavingShuttle(true);
    try {
      const payload = {
        ...shuttleForm,
        capacity: Number(shuttleForm.capacity) || 40,
        assignedDriver: shuttleForm.assignedDriver || null,
        assignedRoute: shuttleForm.assignedRoute || null,
      };
      if (editingShuttleId) {
        await adminService.updateShuttle(editingShuttleId, payload);
        toast.success('Shuttle updated.');
      } else {
        await adminService.createShuttle(payload);
        toast.success('Shuttle created.');
      }
      resetShuttleForm();
      await onChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to save shuttle.'));
    } finally {
      setSavingShuttle(false);
    }
  };

  const handleEditSchedule = (sc) => {
    setEditingScheduleId(sc._id);
    setScheduleForm({
      route: sc.route?._id || sc.route || '',
      shuttle: sc.shuttle?._id || sc.shuttle || '',
      shift: sc.shift || 'MORNING_TO_IST',
      departureTime: sc.departureTime || '07:30',
      arrivalTime: sc.arrivalTime || '08:10',
      daysOfWeek: sc.daysOfWeek || ['MON', 'TUE', 'WED', 'THU', 'FRI'],
      sector: sc.sector || '',
      notes: sc.notes || '',
      isActive: sc.isActive !== false,
    });
  };

  const resetScheduleForm = () => {
    setEditingScheduleId(null);
    setScheduleForm(EMPTY_SCHEDULE_FORM);
  };

  const toggleDay = (day) => {
    setScheduleForm((prev) => {
      const exists = prev.daysOfWeek.includes(day);
      return {
        ...prev,
        daysOfWeek: exists ? prev.daysOfWeek.filter((d) => d !== day) : [...prev.daysOfWeek, day],
      };
    });
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    const targetRoute = scheduleForm.route || routes[0]?._id;
    if (!targetRoute) {
      toast.error('Please select a route.');
      return;
    }
    setSavingSchedule(true);
    try {
      const payload = {
        ...scheduleForm,
        route: targetRoute,
        shuttle: scheduleForm.shuttle || null,
      };
      if (editingScheduleId) {
        await adminService.updateSchedule(editingScheduleId, payload);
        toast.success('Schedule updated.');
      } else {
        await adminService.createSchedule(payload);
        toast.success('Schedule created.');
      }
      resetScheduleForm();
      await onChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to save schedule.'));
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleteBusy(true);
    try {
      if (deletingShuttle) {
        await adminService.deleteShuttle(deletingShuttle._id);
        toast.success(`Shuttle ${deletingShuttle.busNumber} deleted.`);
        setDeletingShuttle(null);
      } else if (deletingSchedule) {
        await adminService.deleteSchedule(deletingSchedule._id);
        toast.success('Schedule deleted.');
        setDeletingSchedule(null);
      }
      await onChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to delete item.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      {/* Shuttles CRUD */}
      <section className="cs-card p-3 p-md-4" aria-labelledby="admin-shuttles-heading">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <Bus size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="admin-shuttles-heading" className="h5 fw-bold mb-0">
              Shuttles &amp; Assignments ({shuttles.length})
            </h2>
          </div>
          {editingShuttleId && (
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={resetShuttleForm}>
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSaveShuttle} className="p-3 rounded border mb-4" style={{ borderColor: 'var(--cs-border)' }}>
          <h3 className="h6 fw-bold mb-3">{editingShuttleId ? 'Edit Shuttle' : 'Add New Shuttle'}</h3>
          <div className="row g-2 mb-3">
            <div className="col-sm-6 col-md-4 col-lg-2">
              <label htmlFor="sh-bus" className="form-label small fw-semibold mb-1">Bus Number</label>
              <input
                id="sh-bus"
                type="text"
                className="form-control"
                placeholder="IST-DEMO-05"
                value={shuttleForm.busNumber}
                onChange={(e) => setShuttleForm({ ...shuttleForm, busNumber: e.target.value })}
                required
              />
            </div>
            <div className="col-sm-6 col-md-4 col-lg-2">
              <label htmlFor="sh-plate" className="form-label small fw-semibold mb-1">Plate Number</label>
              <input
                id="sh-plate"
                type="text"
                className="form-control"
                placeholder="ICT-DEMO-105"
                value={shuttleForm.plateNumber}
                onChange={(e) => setShuttleForm({ ...shuttleForm, plateNumber: e.target.value })}
                required
              />
            </div>
            <div className="col-6 col-md-4 col-lg-1">
              <label htmlFor="sh-cap" className="form-label small fw-semibold mb-1">Cap.</label>
              <input
                id="sh-cap"
                type="number"
                min={8}
                max={120}
                className="form-control"
                value={shuttleForm.capacity}
                onChange={(e) => setShuttleForm({ ...shuttleForm, capacity: e.target.value })}
                required
              />
            </div>
            <div className="col-6 col-md-4 col-lg-2">
              <label htmlFor="sh-state" className="form-label small fw-semibold mb-1">Service State</label>
              <select
                id="sh-state"
                className="form-select"
                value={shuttleForm.serviceState}
                onChange={(e) => setShuttleForm({ ...shuttleForm, serviceState: e.target.value })}
              >
                <option value="IDLE">IDLE</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
                <option value="OFFLINE">OFFLINE</option>
              </select>
            </div>
            <div className="col-sm-6 col-md-4 col-lg-2">
              <label htmlFor="sh-driver" className="form-label small fw-semibold mb-1">Driver</label>
              <select
                id="sh-driver"
                className="form-select"
                value={shuttleForm.assignedDriver}
                onChange={(e) => setShuttleForm({ ...shuttleForm, assignedDriver: e.target.value })}
              >
                <option value="">Unassigned</option>
                {approvedDrivers.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-sm-6 col-md-4 col-lg-3">
              <label htmlFor="sh-route" className="form-label small fw-semibold mb-1">Route</label>
              <select
                id="sh-route"
                className="form-select"
                value={shuttleForm.assignedRoute}
                onChange={(e) => setShuttleForm({ ...shuttleForm, assignedRoute: e.target.value })}
              >
                <option value="">Unassigned</option>
                {routes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.code} — {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" className="btn cs-btn-primary cs-btn-touch px-4" disabled={savingShuttle}>
            {savingShuttle ? 'Saving...' : editingShuttleId ? 'Update Shuttle' : 'Create Shuttle'}
          </button>
        </form>

        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Shuttle</th>
                <th scope="col">Assigned Driver</th>
                <th scope="col">Assigned Route</th>
                <th scope="col">State</th>
                <th scope="col">Occupancy</th>
                <th scope="col" className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {shuttles.map((sh) => (
                <tr key={sh._id}>
                  <td>
                    <div className="fw-bold">{sh.busNumber}</div>
                    <div className="small cs-text-muted">{sh.plateNumber} • {sh.capacity} seats</div>
                  </td>
                  <td className="small">{sh.assignedDriver?.name || 'Unassigned'}</td>
                  <td className="small">{sh.assignedRoute?.code || 'Unassigned'}</td>
                  <td><StatusBadge status={sh.serviceState} /></td>
                  <td><StatusBadge status={sh.occupancy} /></td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => handleEditShuttle(sh)}
                        aria-label={`Edit shuttle ${sh.busNumber}`}
                      >
                        <Edit2 size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => setDeletingShuttle(sh)}
                        aria-label={`Delete shuttle ${sh.busNumber}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Schedules CRUD */}
      <section className="cs-card p-3 p-md-4" aria-labelledby="admin-schedules-heading">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <Calendar size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="admin-schedules-heading" className="h5 fw-bold mb-0">
              Shift Schedules ({schedules.length})
            </h2>
          </div>
          {editingScheduleId && (
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={resetScheduleForm}>
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSaveSchedule} className="p-3 rounded border mb-4" style={{ borderColor: 'var(--cs-border)' }}>
          <h3 className="h6 fw-bold mb-3">{editingScheduleId ? 'Edit Schedule' : 'Add Shift Schedule'}</h3>
          <div className="row g-2 mb-2">
            <div className="col-md-4">
              <label htmlFor="sc-route" className="form-label small fw-semibold mb-1">Route</label>
              <select
                id="sc-route"
                className="form-select"
                value={scheduleForm.route || routes[0]?._id || ''}
                onChange={(e) => setScheduleForm({ ...scheduleForm, route: e.target.value })}
                required
              >
                {routes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.code} — {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-sm-6 col-md-2">
              <label htmlFor="sc-shuttle" className="form-label small fw-semibold mb-1">Shuttle</label>
              <select
                id="sc-shuttle"
                className="form-select"
                value={scheduleForm.shuttle}
                onChange={(e) => setScheduleForm({ ...scheduleForm, shuttle: e.target.value })}
              >
                <option value="">TBA</option>
                {shuttles.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.busNumber}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-sm-6 col-md-2">
              <label htmlFor="sc-shift" className="form-label small fw-semibold mb-1">Shift</label>
              <select
                id="sc-shift"
                className="form-select"
                value={scheduleForm.shift}
                onChange={(e) => setScheduleForm({ ...scheduleForm, shift: e.target.value })}
              >
                <option value="MORNING_TO_IST">MORNING_TO_IST</option>
                <option value="AFTERNOON_FROM_IST">AFTERNOON_FROM_IST</option>
              </select>
            </div>
            <div className="col-6 col-md-2">
              <label htmlFor="sc-dep" className="form-label small fw-semibold mb-1">Departure</label>
              <input
                id="sc-dep"
                type="time"
                className="form-control"
                value={scheduleForm.departureTime}
                onChange={(e) => setScheduleForm({ ...scheduleForm, departureTime: e.target.value })}
                required
              />
            </div>
            <div className="col-6 col-md-2">
              <label htmlFor="sc-arr" className="form-label small fw-semibold mb-1">Arrival</label>
              <input
                id="sc-arr"
                type="time"
                className="form-control"
                value={scheduleForm.arrivalTime}
                onChange={(e) => setScheduleForm({ ...scheduleForm, arrivalTime: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="row g-2 mb-3">
            <div className="col-md-4">
              <label htmlFor="sc-sector" className="form-label small fw-semibold mb-1">Sector Label</label>
              <input
                id="sc-sector"
                type="text"
                className="form-control"
                value={scheduleForm.sector}
                onChange={(e) => setScheduleForm({ ...scheduleForm, sector: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label htmlFor="sc-notes" className="form-label small fw-semibold mb-1">Notes</label>
              <input
                id="sc-notes"
                type="text"
                className="form-control"
                value={scheduleForm.notes}
                onChange={(e) => setScheduleForm({ ...scheduleForm, notes: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <span className="form-label small fw-semibold d-block mb-1">Service Days</span>
              <div className="d-flex flex-wrap gap-1">
                {DAYS.map((day) => {
                  const selected = scheduleForm.daysOfWeek.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      className={`btn btn-sm ${selected ? 'cs-btn-primary' : 'btn-outline-secondary'}`}
                      onClick={() => toggleDay(day)}
                      aria-pressed={selected}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button type="submit" className="btn cs-btn-primary cs-btn-touch px-4" disabled={savingSchedule}>
            {savingSchedule ? 'Saving...' : editingScheduleId ? 'Update Schedule' : 'Create Schedule'}
          </button>
        </form>

        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Shift</th>
                <th scope="col">Time</th>
                <th scope="col">Route</th>
                <th scope="col">Shuttle</th>
                <th scope="col">Days</th>
                <th scope="col" className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {schedules.map((sc) => (
                <tr key={sc._id}>
                  <td>{sc.shift === 'AFTERNOON_FROM_IST' ? 'From IST' : 'To IST'}</td>
                  <td className="fw-bold">{sc.departureTime} → {sc.arrivalTime}</td>
                  <td>{sc.route?.code || 'Route'}</td>
                  <td>{sc.shuttle?.busNumber || 'TBA'}</td>
                  <td className="small cs-text-muted">{(sc.daysOfWeek || []).join(', ')}</td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => handleEditSchedule(sc)}
                        aria-label={`Edit schedule ${sc.departureTime}`}
                      >
                        <Edit2 size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => setDeletingSchedule(sc)}
                        aria-label={`Delete schedule ${sc.departureTime}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deletingShuttle || deletingSchedule)}
        title={`Delete ${deletingShuttle ? 'Shuttle' : 'Schedule'}?`}
        message={
          deletingShuttle
            ? `Permanently delete shuttle ${deletingShuttle.busNumber}?`
            : `Permanently delete ${deletingSchedule?.departureTime} schedule?`
        }
        confirmLabel="Yes, Delete"
        loading={deleteBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeletingShuttle(null);
          setDeletingSchedule(null);
        }}
      />
    </div>
  );
}
