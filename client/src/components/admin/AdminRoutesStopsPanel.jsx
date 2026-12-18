import { useState } from 'react';
import { Edit2, MapPin, Plus, Route as RouteIcon, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { extractApiError } from '../../services/api';
import ConfirmDialog from '../ui/ConfirmDialog';
import StatusBadge from '../ui/StatusBadge';

const EMPTY_STOP_FORM = {
  name: '',
  code: '',
  sector: '',
  lat: '',
  lng: '',
  coordinateSource: 'APPROXIMATE_DEMO',
  coordinateSourceUrl: 'Approximate demo coordinate',
  description: '',
  isCampusStop: false,
  isActive: true,
};

const EMPTY_ROUTE_FORM = {
  name: '',
  code: '',
  direction: 'TO_IST',
  sector: '',
  estimatedDurationMinutes: 40,
  description: '',
  isDemoRoute: true,
  isActive: true,
  stops: [], // [{ stopId, offsetMinutes }]
};

export default function AdminRoutesStopsPanel({
  stops = [],
  routes = [],
  onChanged,
}) {
  // Stops state
  const [editingStopId, setEditingStopId] = useState(null);
  const [stopForm, setStopForm] = useState(EMPTY_STOP_FORM);
  const [savingStop, setSavingStop] = useState(false);
  const [deletingStop, setDeletingStop] = useState(null);

  // Routes state
  const [editingRouteId, setEditingRouteId] = useState(null);
  const [routeForm, setRouteForm] = useState(EMPTY_ROUTE_FORM);
  const [savingRoute, setSavingRoute] = useState(false);
  const [deletingRoute, setDeletingRoute] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [addStopId, setAddStopId] = useState('');
  const [addStopOffset, setAddStopOffset] = useState('0');

  const handleEditStop = (stop) => {
    setEditingStopId(stop._id);
    setStopForm({
      name: stop.name || '',
      code: stop.code || '',
      sector: stop.sector || '',
      lat: String(stop.lat ?? ''),
      lng: String(stop.lng ?? ''),
      coordinateSource: stop.coordinateSource || 'APPROXIMATE_DEMO',
      coordinateSourceUrl: stop.coordinateSourceUrl || '',
      description: stop.description || '',
      isCampusStop: Boolean(stop.isCampusStop),
      isActive: stop.isActive !== false,
    });
  };

  const resetStopForm = () => {
    setEditingStopId(null);
    setStopForm(EMPTY_STOP_FORM);
  };

  const handleSaveStop = async (e) => {
    e.preventDefault();
    setSavingStop(true);
    try {
      const payload = {
        ...stopForm,
        lat: Number(stopForm.lat),
        lng: Number(stopForm.lng),
      };
      if (editingStopId) {
        await adminService.updateStop(editingStopId, payload);
        toast.success('Stop updated.');
      } else {
        await adminService.createStop(payload);
        toast.success('Stop created.');
      }
      resetStopForm();
      await onChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to save stop.'));
    } finally {
      setSavingStop(false);
    }
  };

  const handleEditRoute = (route) => {
    setEditingRouteId(route._id);
    const ordered = [...(route.stops || [])]
      .sort((a, b) => a.sequence - b.sequence)
      .map((s) => ({
        stopId: s.stop?._id || s.stop,
        offsetMinutes: s.offsetMinutes ?? 0,
      }));
    setRouteForm({
      name: route.name || '',
      code: route.code || '',
      direction: route.direction || 'TO_IST',
      sector: route.sector || '',
      estimatedDurationMinutes: route.estimatedDurationMinutes || 40,
      description: route.description || '',
      isDemoRoute: route.isDemoRoute !== false,
      isActive: route.isActive !== false,
      stops: ordered,
    });
  };

  const resetRouteForm = () => {
    setEditingRouteId(null);
    setRouteForm(EMPTY_ROUTE_FORM);
  };

  const handleAddStopToRoute = () => {
    const targetId = addStopId || stops[0]?._id;
    if (!targetId) return;
    setRouteForm((prev) => ({
      ...prev,
      stops: [
        ...prev.stops,
        { stopId: targetId, offsetMinutes: Math.max(0, Number(addStopOffset) || 0) },
      ],
    }));
  };

  const handleRemoveRouteStop = (idx) => {
    setRouteForm((prev) => ({
      ...prev,
      stops: prev.stops.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveRoute = async (e) => {
    e.preventDefault();
    setSavingRoute(true);
    try {
      const formattedStops = routeForm.stops.map((entry, idx) => ({
        stop: entry.stopId,
        sequence: idx + 1,
        offsetMinutes: Number(entry.offsetMinutes) || 0,
      }));
      const geometry = routeForm.stops
        .map((entry) => stops.find((s) => s._id === entry.stopId))
        .filter((s) => s && typeof s.lat === 'number' && typeof s.lng === 'number')
        .map((s) => [s.lat, s.lng]);

      const payload = {
        name: routeForm.name,
        code: routeForm.code,
        direction: routeForm.direction,
        sector: routeForm.sector,
        estimatedDurationMinutes: Number(routeForm.estimatedDurationMinutes) || 40,
        description: routeForm.description,
        isDemoRoute: routeForm.isDemoRoute,
        isActive: routeForm.isActive,
        stops: formattedStops,
        geometry,
      };

      if (editingRouteId) {
        await adminService.updateRoute(editingRouteId, payload);
        toast.success('Route updated.');
      } else {
        await adminService.createRoute(payload);
        toast.success('Route created.');
      }
      resetRouteForm();
      await onChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to save route.'));
    } finally {
      setSavingRoute(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteBusy(true);
    try {
      if (deletingStop) {
        await adminService.deleteStop(deletingStop._id);
        toast.success(`Stop ${deletingStop.code} deleted.`);
        setDeletingStop(null);
      } else if (deletingRoute) {
        await adminService.deleteRoute(deletingRoute._id);
        toast.success(`Route ${deletingRoute.code} deleted.`);
        setDeletingRoute(null);
      }
      await onChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Delete operation failed.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      {/* Routes CRUD */}
      <section className="cs-card p-3 p-md-4" aria-labelledby="admin-routes-heading">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <RouteIcon size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="admin-routes-heading" className="h5 fw-bold mb-0">
              Corridor Routes ({routes.length})
            </h2>
          </div>
          {editingRouteId && (
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={resetRouteForm}>
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSaveRoute} className="p-3 rounded border mb-4" style={{ borderColor: 'var(--cs-border)' }}>
          <h3 className="h6 fw-bold mb-3">{editingRouteId ? 'Edit Route' : 'Create New Route'}</h3>
          <div className="row g-2 mb-2">
            <div className="col-md-4">
              <label htmlFor="rt-name" className="form-label small fw-semibold mb-1">Route Name</label>
              <input
                id="rt-name"
                type="text"
                className="form-control"
                value={routeForm.name}
                onChange={(e) => setRouteForm({ ...routeForm, name: e.target.value })}
                required
              />
            </div>
            <div className="col-sm-6 col-md-2">
              <label htmlFor="rt-code" className="form-label small fw-semibold mb-1">Code</label>
              <input
                id="rt-code"
                type="text"
                className="form-control"
                placeholder="R5-IST"
                value={routeForm.code}
                onChange={(e) => setRouteForm({ ...routeForm, code: e.target.value })}
                required
              />
            </div>
            <div className="col-sm-6 col-md-2">
              <label htmlFor="rt-dir" className="form-label small fw-semibold mb-1">Direction</label>
              <select
                id="rt-dir"
                className="form-select"
                value={routeForm.direction}
                onChange={(e) => setRouteForm({ ...routeForm, direction: e.target.value })}
              >
                <option value="TO_IST">TO_IST</option>
                <option value="FROM_IST">FROM_IST</option>
                <option value="CIRCULAR">CIRCULAR</option>
              </select>
            </div>
            <div className="col-sm-6 col-md-2">
              <label htmlFor="rt-sector" className="form-label small fw-semibold mb-1">Sector</label>
              <input
                id="rt-sector"
                type="text"
                className="form-control"
                value={routeForm.sector}
                onChange={(e) => setRouteForm({ ...routeForm, sector: e.target.value })}
                required
              />
            </div>
            <div className="col-sm-6 col-md-2">
              <label htmlFor="rt-dur" className="form-label small fw-semibold mb-1">Est. Min</label>
              <input
                id="rt-dur"
                type="number"
                min={1}
                max={300}
                className="form-control"
                value={routeForm.estimatedDurationMinutes}
                onChange={(e) => setRouteForm({ ...routeForm, estimatedDurationMinutes: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="rt-desc" className="form-label small fw-semibold mb-1">Description</label>
            <input
              id="rt-desc"
              type="text"
              className="form-control"
              value={routeForm.description}
              onChange={(e) => setRouteForm({ ...routeForm, description: e.target.value })}
            />
          </div>

          {/* Ordered Stop Builder */}
          <div className="p-2 px-3 rounded mb-3" style={{ backgroundColor: 'var(--cs-surface-subtle)' }}>
            <div className="small fw-semibold mb-2">Ordered Stops &amp; Offset Minutes</div>
            <div className="row g-2 align-items-end mb-2">
              <div className="col-md-6">
                <label htmlFor="rt-add-stop" className="form-label small mb-1">Stop</label>
                <select
                  id="rt-add-stop"
                  className="form-select form-select-sm"
                  value={addStopId || stops[0]?._id || ''}
                  onChange={(e) => setAddStopId(e.target.value)}
                >
                  {stops.map((st) => (
                    <option key={st._id} value={st._id}>
                      {st.code} — {st.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-6 col-md-3">
                <label htmlFor="rt-add-offset" className="form-label small mb-1">Offset (min)</label>
                <input
                  id="rt-add-offset"
                  type="number"
                  min={0}
                  className="form-control form-control-sm"
                  value={addStopOffset}
                  onChange={(e) => setAddStopOffset(e.target.value)}
                />
              </div>
              <div className="col-6 col-md-3">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary w-100"
                  onClick={handleAddStopToRoute}
                  disabled={stops.length === 0}
                >
                  <Plus size={14} aria-hidden="true" /> Add Stop
                </button>
              </div>
            </div>

            {routeForm.stops.length > 0 && (
              <div className="d-flex flex-wrap gap-2 mt-2">
                {routeForm.stops.map((entry, idx) => {
                  const st = stops.find((s) => s._id === entry.stopId);
                  return (
                    <span
                      key={`${entry.stopId}-${idx}`}
                      className="badge text-bg-light border d-inline-flex align-items-center gap-1 py-2 px-2"
                    >
                      <span>
                        {idx + 1}. {st?.code || entry.stopId} (+{entry.offsetMinutes}m)
                      </span>
                      <button
                        type="button"
                        className="btn-close"
                        style={{ fontSize: '0.6rem' }}
                        aria-label={`Remove stop ${st?.code || idx + 1}`}
                        onClick={() => handleRemoveRouteStop(idx)}
                      />
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <button type="submit" className="btn cs-btn-primary cs-btn-touch px-4" disabled={savingRoute}>
            {savingRoute ? 'Saving...' : editingRouteId ? 'Update Route' : 'Create Route'}
          </button>
        </form>

        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Code</th>
                <th scope="col">Name</th>
                <th scope="col">Direction</th>
                <th scope="col">Stops</th>
                <th scope="col">Duration</th>
                <th scope="col" className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {routes.map((r) => (
                <tr key={r._id}>
                  <td className="fw-bold">{r.code}</td>
                  <td>
                    <div>{r.name}</div>
                    <div className="small cs-text-muted">{r.sector}</div>
                  </td>
                  <td>{r.direction}</td>
                  <td>{r.stops?.length || 0}</td>
                  <td>~{r.estimatedDurationMinutes} min</td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => handleEditRoute(r)}
                        aria-label={`Edit route ${r.code}`}
                      >
                        <Edit2 size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => setDeletingRoute(r)}
                        aria-label={`Delete route ${r.code}`}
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

      {/* Stops CRUD */}
      <section className="cs-card p-3 p-md-4" aria-labelledby="admin-stops-heading">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <MapPin size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="admin-stops-heading" className="h5 fw-bold mb-0">
              Stops &amp; Coordinate Provenance ({stops.length})
            </h2>
          </div>
          {editingStopId && (
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={resetStopForm}>
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSaveStop} className="p-3 rounded border mb-4" style={{ borderColor: 'var(--cs-border)' }}>
          <h3 className="h6 fw-bold mb-3">{editingStopId ? 'Edit Stop' : 'Create New Stop'}</h3>
          <div className="row g-2 mb-2">
            <div className="col-md-4">
              <label htmlFor="st-name" className="form-label small fw-semibold mb-1">Stop Name</label>
              <input
                id="st-name"
                type="text"
                className="form-control"
                value={stopForm.name}
                onChange={(e) => setStopForm({ ...stopForm, name: e.target.value })}
                required
              />
            </div>
            <div className="col-sm-6 col-md-2">
              <label htmlFor="st-code" className="form-label small fw-semibold mb-1">Code</label>
              <input
                id="st-code"
                type="text"
                className="form-control"
                value={stopForm.code}
                onChange={(e) => setStopForm({ ...stopForm, code: e.target.value })}
                required
              />
            </div>
            <div className="col-sm-6 col-md-2">
              <label htmlFor="st-sector" className="form-label small fw-semibold mb-1">Sector</label>
              <input
                id="st-sector"
                type="text"
                className="form-control"
                value={stopForm.sector}
                onChange={(e) => setStopForm({ ...stopForm, sector: e.target.value })}
                required
              />
            </div>
            <div className="col-6 col-md-2">
              <label htmlFor="st-lat" className="form-label small fw-semibold mb-1">Latitude</label>
              <input
                id="st-lat"
                type="number"
                step="any"
                className="form-control"
                value={stopForm.lat}
                onChange={(e) => setStopForm({ ...stopForm, lat: e.target.value })}
                required
              />
            </div>
            <div className="col-6 col-md-2">
              <label htmlFor="st-lng" className="form-label small fw-semibold mb-1">Longitude</label>
              <input
                id="st-lng"
                type="number"
                step="any"
                className="form-control"
                value={stopForm.lng}
                onChange={(e) => setStopForm({ ...stopForm, lng: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="row g-2 mb-3 align-items-end">
            <div className="col-md-3">
              <label htmlFor="st-src" className="form-label small fw-semibold mb-1">Coordinate Source</label>
              <select
                id="st-src"
                className="form-select"
                value={stopForm.coordinateSource}
                onChange={(e) => setStopForm({ ...stopForm, coordinateSource: e.target.value })}
              >
                <option value="OSM_NOMINATIM">OSM_NOMINATIM</option>
                <option value="APPROXIMATE_DEMO">APPROXIMATE_DEMO</option>
              </select>
            </div>
            <div className="col-md-5">
              <label htmlFor="st-src-url" className="form-label small fw-semibold mb-1">Source URL / Description</label>
              <input
                id="st-src-url"
                type="text"
                className="form-control"
                value={stopForm.coordinateSourceUrl}
                onChange={(e) => setStopForm({ ...stopForm, coordinateSourceUrl: e.target.value })}
              />
            </div>
            <div className="col-md-4 d-flex gap-3 align-items-center pb-2">
              <div className="form-check">
                <input
                  id="st-campus"
                  type="checkbox"
                  className="form-check-input"
                  checked={stopForm.isCampusStop}
                  onChange={(e) => setStopForm({ ...stopForm, isCampusStop: e.target.checked })}
                />
                <label className="form-check-label small" htmlFor="st-campus">Campus Stop</label>
              </div>
              <div className="form-check">
                <input
                  id="st-active"
                  type="checkbox"
                  className="form-check-input"
                  checked={stopForm.isActive}
                  onChange={(e) => setStopForm({ ...stopForm, isActive: e.target.checked })}
                />
                <label className="form-check-label small" htmlFor="st-active">Active</label>
              </div>
            </div>
          </div>

          <button type="submit" className="btn cs-btn-primary cs-btn-touch px-4" disabled={savingStop}>
            {savingStop ? 'Saving...' : editingStopId ? 'Update Stop' : 'Create Stop'}
          </button>
        </form>

        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Code</th>
                <th scope="col">Stop</th>
                <th scope="col">Coords</th>
                <th scope="col">Provenance</th>
                <th scope="col" className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {stops.map((st) => (
                <tr key={st._id}>
                  <td className="fw-bold">{st.code}</td>
                  <td>
                    <div>{st.name}</div>
                    <div className="small cs-text-muted">{st.sector}</div>
                  </td>
                  <td className="small">{st.lat?.toFixed(4)}, {st.lng?.toFixed(4)}</td>
                  <td>
                    <StatusBadge
                      status={st.coordinateSource === 'OSM_NOMINATIM' ? 'ACTIVE' : 'WARNING'}
                      labelOverride={st.coordinateSource}
                    />
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => handleEditStop(st)}
                        aria-label={`Edit stop ${st.code}`}
                      >
                        <Edit2 size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => setDeletingStop(st)}
                        aria-label={`Delete stop ${st.code}`}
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
        open={Boolean(deletingStop || deletingRoute)}
        title={`Delete ${deletingStop ? 'Stop' : 'Route'}?`}
        message={
          deletingStop
            ? `Permanently delete stop ${deletingStop.name} (${deletingStop.code})?`
            : `Permanently delete route ${deletingRoute?.name} (${deletingRoute?.code})?`
        }
        confirmLabel="Yes, Delete"
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeletingStop(null);
          setDeletingRoute(null);
        }}
      />
    </div>
  );
}
