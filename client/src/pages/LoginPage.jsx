import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, MapPin, ShieldCheck, Sparkles, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { getRoleHomePath, useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { extractApiError, extractFieldErrors } from '../services/api';
import { SITE_CONFIG } from '../siteConfig';

const SHOW_DEMO_PANEL =
  import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEMO_PANEL === 'true';

export default function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [demoAccounts, setDemoAccounts] = useState([]);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(from || getRoleHomePath(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate, from]);

  useEffect(() => {
    if (!SHOW_DEMO_PANEL) return;
    let active = true;
    setDemoLoading(true);
    authService
      .getDemoAccounts()
      .then((data) => {
        if (active) setDemoAccounts(data.accounts || []);
      })
      .catch((err) => {
        if (active) setDemoError(extractApiError(err, 'Demo accounts unavailable.'));
      })
      .finally(() => {
        if (active) setDemoLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const validateClient = () => {
    const errors = {};
    if (!form.email.trim()) {
      errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!form.password) {
      errors.password = 'Password is required.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const submitCredentials = async (credentials) => {
    setServerError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login(credentials);
      toast.success(`Welcome back, ${loggedInUser.name}!`);
      navigate(from || getRoleHomePath(loggedInUser.role), { replace: true });
    } catch (err) {
      const msg = extractApiError(err, 'Unable to sign in.');
      setServerError(msg);
      setFieldErrors((prev) => ({ ...prev, ...extractFieldErrors(err) }));
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateClient()) return;
    await submitCredentials({
      email: form.email.trim(),
      password: form.password,
    });
  };

  const handleDemoSignIn = async (account) => {
    setForm({ email: account.email, password: account.password });
    setFieldErrors({});
    await submitCredentials({ email: account.email, password: account.password });
  };

  const { login: loginCopy } = SITE_CONFIG.auth;

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-10 col-xl-9">
          <div className="cs-card overflow-hidden">
            <div className="row g-0">
              <div className="col-lg-5 d-none d-lg-flex flex-column justify-content-between p-4 text-white position-relative cs-auth-aside">
                <img
                  src={SITE_CONFIG.howItWorks.imagePath}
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
                      <span className="px-3 py-1 rounded-pill small fw-semibold cs-pill-teal">
                        {loginCopy.badge}
                      </span>
                    </div>
                    <h2 className="h4 fw-bold text-white mb-2">{loginCopy.asideTitle}</h2>
                    <p className="small mb-0 cs-auth-aside-copy">
                      {loginCopy.asideSubtitle}
                    </p>
                  </div>

                  <div className="d-flex flex-column gap-2 small">
                    <div className="d-flex align-items-center gap-2">
                      <MapPin size={15} className="text-info" aria-hidden="true" />
                      <span>Live Corridor &amp; Stop Tracking</span>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <Users size={15} className="text-warning" aria-hidden="true" />
                      <span>Driver-Verified Seat Alerts</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-lg-7 p-4 p-md-5">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <LogIn size={20} className="text-info" aria-hidden="true" />
                  <span className="small fw-semibold text-uppercase cs-text-muted">Account Access</span>
                </div>
                <h1 className="h3 fw-bold mb-1">{loginCopy.heading}</h1>
                <p className="small cs-text-muted mb-4">{loginCopy.subtitle}</p>

            {serverError && (
              <div className="alert alert-danger py-2 small" role="alert">
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label htmlFor="login-email" className="form-label fw-semibold">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                  value={form.email}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, email: e.target.value }));
                    setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  placeholder={loginCopy.emailPlaceholder}
                  aria-describedby={fieldErrors.email ? 'login-email-err' : undefined}
                />
                {fieldErrors.email && (
                  <div id="login-email-err" className="invalid-feedback">
                    {fieldErrors.email}
                  </div>
                )}
              </div>

              <div className="mb-4">
                <label htmlFor="login-password" className="form-label fw-semibold">
                  Password
                </label>
                <div className="input-group">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
                    value={form.password}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, password: e.target.value }));
                      setFieldErrors((prev) => ({ ...prev, password: '' }));
                    }}
                    aria-describedby={fieldErrors.password ? 'login-pass-err' : undefined}
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary cs-password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                  {fieldErrors.password && (
                    <div id="login-pass-err" className="invalid-feedback">
                      {fieldErrors.password}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="btn cs-btn-primary cs-btn-touch w-100"
                disabled={submitting}
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            <div className="text-center mt-4 small cs-text-muted">
              New IST student?{' '}
              <Link to="/register" className="fw-semibold" style={{ color: 'var(--cs-teal)' }}>
                Create a Student Account
              </Link>
            </div>
              </div>
            </div>
          </div>

          {SHOW_DEMO_PANEL && (
            <aside
              className="cs-card p-3 p-md-4 mt-4"
              aria-label="Development demo login panel"
              style={{ borderLeft: '4px solid var(--cs-teal)' }}
            >
              <div className="d-flex align-items-center gap-2 mb-2">
                <Sparkles size={18} style={{ color: 'var(--cs-teal)' }} aria-hidden="true" />
                <h2 className="h6 fw-bold mb-0">Development Demo Login Panel</h2>
              </div>
              <p className="small cs-text-muted mb-3">
                Visible only when <code>VITE_ENABLE_DEMO_PANEL=true</code> in development mode. Uses seeded credentials through the real login endpoint.
              </p>
              {demoLoading && <p className="small cs-text-muted mb-0">Loading demo accounts...</p>}
              {demoError && <p className="small text-danger mb-0">{demoError}</p>}
              {!demoLoading && !demoError && demoAccounts.length > 0 && (
                <div className="d-flex flex-column gap-2">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      className="btn btn-outline-secondary cs-btn-touch justify-content-between px-3 text-start"
                      onClick={() => handleDemoSignIn(acc)}
                      disabled={submitting}
                    >
                      <span className="small fw-semibold">{acc.label}</span>
                      <span className="badge text-bg-info">{acc.role}</span>
                    </button>
                  ))}
                </div>
              )}
            </aside>
          )}

          <div className="d-flex align-items-center justify-content-center gap-2 mt-3 small cs-text-muted">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Authenticated via HTTP-only session cookies</span>
          </div>
        </div>
      </div>
    </div>
  );
}
