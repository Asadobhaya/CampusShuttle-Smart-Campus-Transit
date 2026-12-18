import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, Eye, EyeOff, Shield, ShieldCheck, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { getRoleHomePath, useAuth } from '../context/AuthContext';
import { extractApiError, extractFieldErrors } from '../services/api';
import { SITE_CONFIG } from '../siteConfig';

function evaluatePasswordStrength(password) {
  if (!password) return { label: 'Enter password', score: 0, color: 'var(--cs-text-secondary)' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: 'Weak', score: 1, color: 'var(--cs-danger)' };
  if (score <= 3) return { label: 'Fair', score: 2, color: 'var(--cs-warning)' };
  return { label: 'Strong', score: 3, color: 'var(--cs-success)' };
}

export default function RegisterPage() {
  const { register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    registrationNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getRoleHomePath(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const strength = evaluatePasswordStrength(form.password);

  const validateClient = () => {
    const errors = {};
    if (form.name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (form.password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    }
    if (form.confirmPassword !== form.password) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validateClient()) return;

    setSubmitting(true);
    try {
      const created = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        registrationNumber: form.registrationNumber.trim() || undefined,
        password: form.password,
      });
      toast.success(`Student account created for ${created.name}!`);
      navigate('/student', { replace: true });
    } catch (err) {
      const msg = extractApiError(err, 'Registration failed.');
      setServerError(msg);
      setFieldErrors((prev) => ({ ...prev, ...extractFieldErrors(err) }));
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const { register: regCopy } = SITE_CONFIG.auth;

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-10 col-xl-9">
          <div className="cs-card overflow-hidden">
            <div className="row g-0">
              <div className="col-lg-5 d-none d-lg-flex flex-column justify-content-between p-4 text-white position-relative cs-auth-aside">
                <img
                  src={SITE_CONFIG.hero.imagePath}
                  alt=""
                  className="cs-hero-photo cs-auth-aside-photo"
                />
                <div className="position-relative z-1 d-flex flex-column justify-content-between h-100">
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-3">
                      <img
                        src={SITE_CONFIG.brand.logoPath}
                        alt={`${SITE_CONFIG.brand.name} logo`}
                        className="rounded-3 flex-shrink-0 cs-auth-aside-logo"
                      />
                      <span className="px-3 py-1 rounded-pill small fw-semibold cs-pill-amber">
                        {regCopy.badge}
                      </span>
                    </div>
                    <h2 className="h4 fw-bold text-white mb-2">{regCopy.asideTitle}</h2>
                    <p className="small mb-0 cs-auth-aside-copy">
                      {regCopy.asideSubtitle}
                    </p>
                  </div>

                  <div className="d-flex flex-column gap-2 small">
                    <div className="d-flex align-items-center gap-2">
                      <Clock size={15} className="text-info" aria-hidden="true" />
                      <span>Morning &amp; Afternoon Timetables</span>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <ShieldCheck size={15} className="text-warning" aria-hidden="true" />
                      <span>Verified Driver Contacts</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-lg-7 p-4 p-md-5">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <UserPlus size={20} className="text-info" aria-hidden="true" />
                  <span className="small fw-semibold text-uppercase cs-text-muted">Student Registration</span>
                </div>
                <h1 className="h3 fw-bold mb-1">{regCopy.heading}</h1>
                <p className="small cs-text-muted mb-4">{regCopy.subtitle}</p>

            {serverError && (
              <div className="alert alert-danger py-2 small" role="alert">
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label htmlFor="reg-name" className="form-label fw-semibold">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  className={`form-control ${fieldErrors.name ? 'is-invalid' : ''}`}
                  value={form.name}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, name: e.target.value }));
                    setFieldErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder={regCopy.namePlaceholder}
                />
                {fieldErrors.name && <div className="invalid-feedback">{fieldErrors.name}</div>}
              </div>

              <div className="row g-3 mb-3">
                <div className="col-sm-7">
                  <label htmlFor="reg-email" className="form-label fw-semibold">
                    Email Address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                    value={form.email}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, email: e.target.value }));
                      setFieldErrors((p) => ({ ...p, email: '' }));
                    }}
                    placeholder={regCopy.emailPlaceholder}
                  />
                  {fieldErrors.email && <div className="invalid-feedback">{fieldErrors.email}</div>}
                </div>

                <div className="col-sm-5">
                  <label htmlFor="reg-id" className="form-label fw-semibold">
                    Reg. No. <span className="cs-text-muted fw-normal">(Optional)</span>
                  </label>
                  <input
                    id="reg-id"
                    type="text"
                    className={`form-control ${fieldErrors.registrationNumber ? 'is-invalid' : ''}`}
                    value={form.registrationNumber}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, registrationNumber: e.target.value }));
                      setFieldErrors((p) => ({ ...p, registrationNumber: '' }));
                    }}
                    placeholder={regCopy.regNoPlaceholder}
                  />
                  {fieldErrors.registrationNumber && (
                    <div className="invalid-feedback">{fieldErrors.registrationNumber}</div>
                  )}
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="reg-password" className="form-label fw-semibold">
                  Password
                </label>
                <div className="input-group">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
                    value={form.password}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, password: e.target.value }));
                      setFieldErrors((p) => ({ ...p, password: '' }));
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary cs-password-toggle"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                  {fieldErrors.password && <div className="invalid-feedback">{fieldErrors.password}</div>}
                </div>

                {form.password && (
                  <div className="mt-2 d-flex align-items-center justify-content-between small" aria-live="polite">
                    <span className="d-inline-flex align-items-center gap-1" style={{ color: strength.color }}>
                      {strength.score === 3 ? (
                        <CheckCircle2 size={14} aria-hidden="true" />
                      ) : strength.score === 2 ? (
                        <Shield size={14} aria-hidden="true" />
                      ) : (
                        <AlertCircle size={14} aria-hidden="true" />
                      )}
                      <span>Strength: <strong>{strength.label}</strong></span>
                    </span>
                    <span className="cs-text-muted">Min 8 characters</span>
                  </div>
                )}
              </div>

              <div className="mb-4">
                <label htmlFor="reg-confirm" className="form-label fw-semibold">
                  Confirm Password
                </label>
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`form-control ${fieldErrors.confirmPassword ? 'is-invalid' : ''}`}
                  value={form.confirmPassword}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, confirmPassword: e.target.value }));
                    setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                  }}
                />
                {fieldErrors.confirmPassword && (
                  <div className="invalid-feedback">{fieldErrors.confirmPassword}</div>
                )}
              </div>

              <button
                type="submit"
                className="btn cs-btn-primary cs-btn-touch w-100"
                disabled={submitting}
              >
                {submitting ? 'Creating Account...' : 'Create Student Account'}
              </button>
            </form>

            <div className="text-center mt-4 small cs-text-muted">
              Already registered?{' '}
              <Link to="/login" className="fw-semibold" style={{ color: 'var(--cs-teal)' }}>
                Sign In
              </Link>
            </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
