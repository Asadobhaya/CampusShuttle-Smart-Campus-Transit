import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Send, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { transitService } from '../../services/transitService';
import { extractApiError } from '../../services/api';
import ConfirmDialog from '../ui/ConfirmDialog';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';
import { formatDateTime } from '../../utils/transitUtils';

const CATEGORIES = ['TRAFFIC', 'BREAKDOWN', 'DIVERSION', 'WEATHER', 'GENERAL'];
const SEVERITIES = ['INFO', 'WARNING', 'CRITICAL'];

export default function AdminDelayLogsPanel({
  routes = [],
  shuttles = [],
  onAlertsChanged,
}) {
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    severity: '',
    route: '',
    page: 1,
  });
  const [logsState, setLogsState] = useState({
    loading: true,
    error: null,
    logs: [],
    total: 0,
    pages: 1,
  });

  // Create Alert Form
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('TRAFFIC');
  const [severity, setSeverity] = useState('WARNING');
  const [affectedRoute, setAffectedRoute] = useState('');
  const [affectedShuttle, setAffectedShuttle] = useState('');
  const [creating, setCreating] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [deletingLog, setDeletingLog] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadLogs = useCallback(async () => {
    setLogsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const params = { page: filters.page, limit: 15 };
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      if (filters.severity) params.severity = filters.severity;
      if (filters.route) params.route = filters.route;
      const res = await adminService.getDelayLogs(params);
      setLogsState({
        loading: false,
        error: null,
        logs: res.logs || [],
        total: res.total || 0,
        pages: res.pages || 1,
      });
    } catch (err) {
      setLogsState({
        loading: false,
        error: extractApiError(err, 'Unable to load delay logs.'),
        logs: [],
        total: 0,
        pages: 1,
      });
    }
  }, [filters]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await transitService.createAlert({
        title: title.trim(),
        message: message.trim(),
        category,
        severity,
        affectedRoute: affectedRoute || undefined,
        affectedShuttle: affectedShuttle || undefined,
      });
      toast.success('Official alert published.');
      setTitle('');
      setMessage('');
      await loadLogs();
      if (onAlertsChanged) onAlertsChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to create alert.'));
    } finally {
      setCreating(false);
    }
  };

  const handleResolve = async (id) => {
    try {
      await transitService.resolveAlert(id);
      toast.success('Alert resolved.');
      await loadLogs();
      if (onAlertsChanged) onAlertsChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to resolve alert.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingLog?._id) return;
    setDeleteBusy(true);
    try {
      await adminService.deleteAlert(deletingLog._id);
      toast.success('Alert deleted.');
      setDeletingLog(null);
      await loadLogs();
      if (onAlertsChanged) onAlertsChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to delete alert.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      if (filters.severity) params.severity = filters.severity;
      if (filters.route) params.route = filters.route;
      const blob = await adminService.exportDelayLogsCsv(params);
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'campusshuttle-delay-logs.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Delay logs CSV downloaded.');
    } catch (err) {
      toast.error(extractApiError(err, 'CSV export failed.'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      {/* Publish Alert Form */}
      <section className="cs-card p-3 p-md-4" aria-labelledby="admin-alert-create-heading">
        <div className="d-flex align-items-center gap-2 mb-3">
          <AlertTriangle size={20} style={{ color: 'var(--cs-warning)' }} aria-hidden="true" />
          <h2 id="admin-alert-create-heading" className="h5 fw-bold mb-0">
            Broadcast Official Service Alert
          </h2>
        </div>

        <form onSubmit={handleCreateAlert} className="row g-2">
          <div className="col-md-4">
            <label htmlFor="adm-al-title" className="form-label small fw-semibold mb-1">Title</label>
            <input
              id="adm-al-title"
              type="text"
              className="form-control"
              minLength={3}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="col-6 col-md-2">
            <label htmlFor="adm-al-cat" className="form-label small fw-semibold mb-1">Category</label>
            <select
              id="adm-al-cat"
              className="form-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label htmlFor="adm-al-sev" className="form-label small fw-semibold mb-1">Severity</label>
            <select
              id="adm-al-sev"
              className="form-select"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
            >
              {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label htmlFor="adm-al-rt" className="form-label small fw-semibold mb-1">Route</label>
            <select
              id="adm-al-rt"
              className="form-select"
              value={affectedRoute}
              onChange={(e) => setAffectedRoute(e.target.value)}
            >
              <option value="">All Routes</option>
              {routes.map((r) => <option key={r._id} value={r._id}>{r.code}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label htmlFor="adm-al-sh" className="form-label small fw-semibold mb-1">Shuttle</label>
            <select
              id="adm-al-sh"
              className="form-select"
              value={affectedShuttle}
              onChange={(e) => setAffectedShuttle(e.target.value)}
            >
              <option value="">Any</option>
              {shuttles.map((s) => <option key={s._id} value={s._id}>{s.busNumber}</option>)}
            </select>
          </div>
          <div className="col-md-9">
            <label htmlFor="adm-al-msg" className="form-label small fw-semibold mb-1">Message</label>
            <input
              id="adm-al-msg"
              type="text"
              className="form-control"
              minLength={5}
              maxLength={600}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
          </div>
          <div className="col-md-3 d-flex align-items-end">
            <button type="submit" className="btn cs-btn-primary cs-btn-touch w-100" disabled={creating}>
              <Send size={16} aria-hidden="true" />
              <span>{creating ? 'Publishing...' : 'Publish Alert'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Delay Logs Table & CSV Export */}
      <section className="cs-card p-3 p-md-4" aria-labelledby="admin-logs-heading">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h2 id="admin-logs-heading" className="h5 fw-bold mb-0">
              Delay &amp; Incident Logs ({logsState.total})
            </h2>
            <p className="small cs-text-muted mb-0">
              Filter historical incidents and export matching records to CSV.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline-primary cs-btn-touch px-3"
            onClick={handleExportCsv}
            disabled={exporting}
          >
            <Download size={16} aria-hidden="true" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>

        {/* Filter Row */}
        <div className="row g-2 mb-3">
          <div className="col-6 col-md-3">
            <select
              aria-label="Filter logs by status"
              className="form-select form-select-sm"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select
              aria-label="Filter logs by category"
              className="form-select form-select-sm"
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select
              aria-label="Filter logs by severity"
              className="form-select form-select-sm"
              value={filters.severity}
              onChange={(e) => setFilters({ ...filters, severity: e.target.value, page: 1 })}
            >
              <option value="">All Severities</option>
              {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select
              aria-label="Filter logs by route"
              className="form-select form-select-sm"
              value={filters.route}
              onChange={(e) => setFilters({ ...filters, route: e.target.value, page: 1 })}
            >
              <option value="">All Routes</option>
              {routes.map((r) => <option key={r._id} value={r._id}>{r.code}</option>)}
            </select>
          </div>
        </div>

        {logsState.loading && <LoadingSkeleton lines={5} />}
        {!logsState.loading && logsState.error && (
          <StateMessage
            variant="error"
            title="Unable to load delay logs"
            message={logsState.error}
            onRetry={loadLogs}
          />
        )}
        {!logsState.loading && !logsState.error && logsState.logs.length === 0 && (
          <StateMessage
            variant="empty"
            title="No delay logs found"
            message="No incident logs match your current filter selection."
          />
        )}
        {!logsState.loading && !logsState.error && logsState.logs.length > 0 && (
          <>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th scope="col">Incident</th>
                    <th scope="col">Severity / Status</th>
                    <th scope="col">Route / Shuttle</th>
                    <th scope="col">Created</th>
                    <th scope="col" className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {logsState.logs.map((log) => (
                    <tr key={log._id}>
                      <td>
                        <div className="fw-semibold">{log.title}</div>
                        <div className="small cs-text-muted">{log.message}</div>
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-1">
                          <StatusBadge status={log.severity} />
                          <StatusBadge
                            status={log.status === 'RESOLVED' ? 'RESOLVED' : 'ACTIVE'}
                            labelOverride={log.status}
                          />
                        </div>
                      </td>
                      <td className="small">
                        {log.affectedRoute?.code || 'All'} / {log.affectedShuttle?.busNumber || 'N/A'}
                      </td>
                      <td className="small cs-text-muted">{formatDateTime(log.createdAt)}</td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          {log.status === 'ACTIVE' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-success"
                              onClick={() => handleResolve(log._id)}
                              aria-label={`Resolve alert ${log.title}`}
                            >
                              <CheckCircle2 size={14} aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setDeletingLog(log)}
                            aria-label={`Delete alert ${log.title}`}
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

            {logsState.pages > 1 && (
              <div className="d-flex align-items-center justify-content-between mt-3 small">
                <span>
                  Page {filters.page} of {logsState.pages}
                </span>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    disabled={filters.page <= 1}
                    onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    disabled={filters.page >= logsState.pages}
                    onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deletingLog)}
        title="Delete Alert Log?"
        message={`Permanently delete alert "${deletingLog?.title}"?`}
        confirmLabel="Yes, Delete"
        loading={deleteBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingLog(null)}
      />
    </div>
  );
}
