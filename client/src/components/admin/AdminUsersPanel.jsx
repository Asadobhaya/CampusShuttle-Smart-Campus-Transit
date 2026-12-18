import { useMemo, useState } from 'react';
import { CheckCircle2, Edit2, Search, Trash2, UserCheck, UserPlus, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../services/adminService';
import { extractApiError } from '../../services/api';
import ConfirmDialog from '../ui/ConfirmDialog';
import LoadingSkeleton from '../ui/LoadingSkeleton';
import StateMessage from '../ui/StateMessage';
import StatusBadge from '../ui/StatusBadge';

const EMPTY_USER_FORM = {
  name: '',
  email: '',
  password: '',
  registrationNumber: '',
  role: 'DRIVER',
  driverApprovalStatus: 'APPROVED',
  phone: '',
  phoneApproved: false,
  assignedShuttle: '',
  assignedRoute: '',
  isActive: true,
};

export default function AdminUsersPanel({
  users = [],
  shuttles = [],
  routes = [],
  loading,
  error,
  onRetry,
  onChanged,
}) {
  const { user: currentUser } = useAuth();
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_USER_FORM);
  const [saving, setSaving] = useState(false);
  const [approvingId, setApprovingId] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const pendingDrivers = useMemo(
    () => users.filter((u) => u.role === 'DRIVER' && u.driverApprovalStatus === 'PENDING'),
    [users]
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter === 'PENDING_DRIVERS') {
        if (!(u.role === 'DRIVER' && u.driverApprovalStatus === 'PENDING')) return false;
      } else if (roleFilter !== 'ALL' && u.role !== roleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.registrationNumber?.toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, searchQuery]);

  const startEdit = (u) => {
    setEditingUser(u);
    setForm({
      name: u.name || '',
      email: u.email || '',
      password: '',
      registrationNumber: u.registrationNumber || '',
      role: u.role || 'STUDENT',
      driverApprovalStatus: u.driverApprovalStatus || 'NOT_APPLICABLE',
      phone: u.phone || '',
      phoneApproved: Boolean(u.phoneApproved),
      assignedShuttle: u.assignedShuttle?._id || u.assignedShuttle || '',
      assignedRoute: u.assignedRoute?._id || u.assignedRoute || '',
      isActive: u.isActive !== false,
    });
  };

  const resetForm = () => {
    setEditingUser(null);
    setForm(EMPTY_USER_FORM);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingUser) {
        await adminService.updateUser(editingUser._id, {
          name: form.name,
          registrationNumber: form.registrationNumber.trim() || null,
          role: form.role,
          driverApprovalStatus: form.driverApprovalStatus,
          phone: form.phone.trim() || null,
          phoneApproved: form.phoneApproved,
          assignedShuttle: form.assignedShuttle || null,
          assignedRoute: form.assignedRoute || null,
          isActive: form.isActive,
        });
        toast.success(`Updated user ${form.name}.`);
      } else {
        await adminService.createUser({
          name: form.name,
          email: form.email,
          password: form.password,
          registrationNumber: form.registrationNumber.trim() || undefined,
          role: form.role,
          driverApprovalStatus: form.driverApprovalStatus,
          phone: form.phone.trim() || null,
          phoneApproved: form.phoneApproved,
          assignedShuttle: form.assignedShuttle || null,
          assignedRoute: form.assignedRoute || null,
        });
        toast.success(`Provisioned ${form.role} account for ${form.email}.`);
      }
      resetForm();
      await onChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to save user account.'));
    } finally {
      setSaving(false);
    }
  };

  const handleApproveDriver = async (driverId, status) => {
    setApprovingId(driverId);
    try {
      const res = await adminService.approveDriver(driverId, status);
      toast.success(res.message || `Driver ${status.toLowerCase()}.`);
      await onChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Driver approval failed.'));
    } finally {
      setApprovingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    setDeletingBusy(true);
    try {
      const res = await adminService.deleteUser(deletingUser._id);
      toast.success(res.message || 'User removed.');
      if (editingUser?._id === deletingUser._id) {
        resetForm();
      }
      setDeletingUser(null);
      await onChanged();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to remove user.'));
    } finally {
      setDeletingBusy(false);
    }
  };

  if (loading) return <LoadingSkeleton lines={6} />;
  if (error) {
    return (
      <StateMessage
        variant="error"
        title="Unable to load user directory"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  return (
    <div className="d-flex flex-column gap-3">
      {/* Pending Driver Approvals Queue */}
      {pendingDrivers.length > 0 && (
        <section
          className="cs-card p-3 p-md-4"
          style={{ borderLeft: '4px solid var(--cs-warning)' }}
          aria-labelledby="pending-drivers-heading"
        >
          <div className="d-flex align-items-center gap-2 mb-2">
            <UserCheck size={20} style={{ color: 'var(--cs-warning)' }} aria-hidden="true" />
            <h2 id="pending-drivers-heading" className="h5 fw-bold mb-0">
              Pending Driver Approvals ({pendingDrivers.length})
            </h2>
          </div>
          <div className="d-flex flex-column gap-2">
            {pendingDrivers.map((d) => (
              <div
                key={d._id}
                className="p-2 px-3 rounded border d-flex flex-wrap align-items-center justify-content-between gap-2"
                style={{ borderColor: 'var(--cs-border)', backgroundColor: 'var(--cs-surface-subtle)' }}
              >
                <div>
                  <div className="fw-semibold">{d.name}</div>
                  <div className="small cs-text-muted">{d.email}</div>
                </div>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-success cs-btn-touch px-3"
                    disabled={approvingId === d._id}
                    onClick={() => handleApproveDriver(d._id, 'APPROVED')}
                  >
                    <CheckCircle2 size={15} aria-hidden="true" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger cs-btn-touch px-3"
                    disabled={approvingId === d._id}
                    onClick={() => handleApproveDriver(d._id, 'REJECTED')}
                  >
                    <XCircle size={15} aria-hidden="true" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* User Provision / Edit Form */}
      <section className="cs-card p-3 p-md-4" aria-labelledby="admin-users-heading">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <UserPlus size={20} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
            <h2 id="admin-users-heading" className="h5 fw-bold mb-0">
              Users, Roles &amp; Driver Assignments ({users.length})
            </h2>
          </div>
          {editingUser && (
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={resetForm}>
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSaveUser} className="p-3 rounded border mb-4" style={{ borderColor: 'var(--cs-border)' }}>
          <h3 className="h6 fw-bold mb-3">
            {editingUser ? `Edit User: ${editingUser.email}` : 'Provision New User / Driver'}
          </h3>
          <div className="row g-2 mb-2">
            <div className="col-md-3">
              <label htmlFor="usr-name" className="form-label small fw-semibold mb-1">Full Name</label>
              <input
                id="usr-name"
                type="text"
                className="form-control"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            {!editingUser && (
              <>
                <div className="col-md-3">
                  <label htmlFor="usr-email" className="form-label small fw-semibold mb-1">Email</label>
                  <input
                    id="usr-email"
                    type="email"
                    className="form-control"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-2">
                  <label htmlFor="usr-pass" className="form-label small fw-semibold mb-1">Password</label>
                  <input
                    id="usr-pass"
                    type="password"
                    minLength={8}
                    className="form-control"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                  />
                </div>
              </>
            )}
            <div className="col-6 col-md-2">
              <label htmlFor="usr-role" className="form-label small fw-semibold mb-1">Role</label>
              <select
                id="usr-role"
                className="form-select"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="STUDENT">STUDENT</option>
                <option value="DRIVER">DRIVER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <div className="col-6 col-md-2">
              <label htmlFor="usr-approval" className="form-label small fw-semibold mb-1">Driver Approval</label>
              <select
                id="usr-approval"
                className="form-select"
                value={form.driverApprovalStatus}
                onChange={(e) => setForm({ ...form, driverApprovalStatus: e.target.value })}
                disabled={form.role !== 'DRIVER'}
              >
                <option value="APPROVED">APPROVED</option>
                <option value="PENDING">PENDING</option>
                <option value="REJECTED">REJECTED</option>
                <option value="NOT_APPLICABLE">NOT_APPLICABLE</option>
              </select>
            </div>
          </div>

          <div className="row g-2 mb-3 align-items-end">
            <div className="col-12 col-sm-6 col-lg-2">
              <label htmlFor="usr-reg" className="form-label small fw-semibold mb-1">Reg. No. (Optional)</label>
              <input
                id="usr-reg"
                type="text"
                className="form-control"
                placeholder="240201027"
                value={form.registrationNumber}
                onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
              />
            </div>
            <div className="col-12 col-sm-6 col-lg-2">
              <label htmlFor="usr-phone" className="form-label small fw-semibold mb-1">Phone (Optional)</label>
              <input
                id="usr-phone"
                type="text"
                className="form-control"
                placeholder="+92-300-0000000"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="col-12 col-sm-6 col-lg-2">
              <label htmlFor="usr-shuttle" className="form-label small fw-semibold mb-1">Assigned Shuttle</label>
              <select
                id="usr-shuttle"
                className="form-select"
                value={form.assignedShuttle}
                onChange={(e) => setForm({ ...form, assignedShuttle: e.target.value })}
              >
                <option value="">None</option>
                {shuttles.map((s) => (
                  <option key={s._id} value={s._id}>{s.busNumber}</option>
                ))}
              </select>
            </div>
            <div className="col-12 col-sm-6 col-lg-3">
              <label htmlFor="usr-route" className="form-label small fw-semibold mb-1">Assigned Route</label>
              <select
                id="usr-route"
                className="form-select"
                value={form.assignedRoute}
                onChange={(e) => setForm({ ...form, assignedRoute: e.target.value })}
              >
                <option value="">None</option>
                {routes.map((r) => (
                  <option key={r._id} value={r._id}>{r.code}</option>
                ))}
              </select>
            </div>
            <div className="col-12 col-lg-3 d-flex flex-wrap gap-3 align-items-center pb-2">
              <div className="form-check">
                <input
                  id="usr-phone-ok"
                  type="checkbox"
                  className="form-check-input"
                  checked={form.phoneApproved}
                  onChange={(e) => setForm({ ...form, phoneApproved: e.target.checked })}
                />
                <label className="form-check-label small" htmlFor="usr-phone-ok">Phone Approved</label>
              </div>
              {editingUser && (
                <div className="form-check">
                  <input
                    id="usr-active"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  <label className="form-check-label small" htmlFor="usr-active">Active</label>
                </div>
              )}
            </div>
          </div>

          <button type="submit" className="btn cs-btn-primary cs-btn-touch px-4" disabled={saving}>
            {saving ? 'Saving...' : editingUser ? 'Update User' : 'Provision User'}
          </button>
        </form>

        {/* Filter Bar + Search */}
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 mb-3">
          <div className="cs-tab-strip mb-0">
            {[
              { id: 'ALL', label: `All (${users.length})` },
              { id: 'STUDENT', label: 'Students' },
              { id: 'DRIVER', label: 'Drivers' },
              { id: 'PENDING_DRIVERS', label: `Pending Drivers (${pendingDrivers.length})` },
              { id: 'ADMIN', label: 'Admins' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`cs-tab-btn ${roleFilter === f.id ? 'active' : ''}`}
                onClick={() => setRoleFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="input-group cs-search-wrap">
            <span className="input-group-text">
              <Search size={15} aria-hidden="true" />
            </span>
            <input
              type="search"
              className="form-control"
              placeholder="Search name, email, reg no..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search users"
            />
          </div>
        </div>

        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Role / Status</th>
                <th scope="col">Assignment</th>
                <th scope="col">Contact</th>
                <th scope="col" className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div className="fw-semibold">{u.name}</div>
                    <div className="small cs-text-muted">
                      {u.email}
                      {u.registrationNumber ? ` • Reg: ${u.registrationNumber}` : ''}
                    </div>
                  </td>
                  <td>
                    <div className="d-flex flex-wrap gap-1">
                      <span className="badge text-bg-secondary">{u.role}</span>
                      {u.role === 'DRIVER' && (
                        <StatusBadge
                          status={
                            u.driverApprovalStatus === 'APPROVED'
                              ? 'ACTIVE'
                              : u.driverApprovalStatus === 'PENDING'
                              ? 'WARNING'
                              : 'OFFLINE'
                          }
                          labelOverride={u.driverApprovalStatus}
                        />
                      )}
                      {!u.isActive && <StatusBadge status="OFFLINE" labelOverride="Inactive" />}
                    </div>
                  </td>
                  <td className="small">
                    {u.assignedShuttle?.busNumber || '—'} / {u.assignedRoute?.code || '—'}
                  </td>
                  <td className="small cs-text-muted">
                    {u.phone ? `${u.phone} (${u.phoneApproved ? 'Approved' : 'Hidden'})` : 'None'}
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      {u.role === 'DRIVER' && u.driverApprovalStatus !== 'APPROVED' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-success"
                          disabled={approvingId === u._id}
                          onClick={() => handleApproveDriver(u._id, 'APPROVED')}
                        >
                          Approve
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => startEdit(u)}
                        aria-label={`Edit user ${u.email}`}
                      >
                        <Edit2 size={14} aria-hidden="true" />
                      </button>
                      {currentUser?._id !== u._id && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => setDeletingUser(u)}
                          aria-label={`Delete user ${u.email}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deletingUser)}
        title="Remove User Account?"
        message={
          deletingUser
            ? `Permanently remove ${deletingUser.name} (${deletingUser.email}) from MongoDB? Any shuttle assignment for this user will be cleared.`
            : ''
        }
        confirmLabel="Remove User"
        confirmVariant="danger"
        loading={deletingBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingUser(null)}
      />
    </div>
  );
}
