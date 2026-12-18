import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Compass,
  HelpCircle,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Sun,
  UserPlus,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useTheme } from '../context/ThemeContext';
import { getRoleHomePath, useAuth } from '../context/AuthContext';
import { SITE_CONFIG } from '../siteConfig';
import GuidedTourModal, { TOUR_STORAGE_KEY } from '../components/ui/GuidedTourModal';

export default function AppLayout() {
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideMode, setGuideMode] = useState('tour');
  const navigate = useNavigate();

  useEffect(() => {
    try {
      if (isAuthenticated && !localStorage.getItem(TOUR_STORAGE_KEY)) {
        setGuideMode('tour');
        setGuideOpen(true);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, [isAuthenticated]);

  const handleCloseGuide = (markDone) => {
    if (markDone) {
      try {
        localStorage.setItem(TOUR_STORAGE_KEY, '1');
      } catch {
        // Ignore storage restrictions
      }
    }
    setGuideOpen(false);
  };

  const openGuide = (mode = 'tour') => {
    setGuideMode(mode);
    setGuideOpen(true);
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    toast.success('Signed out.');
    navigate('/login');
  };

  const navItems = isAuthenticated
    ? [
        { to: '/', label: 'Home', Icon: Compass, end: true },
        { to: getRoleHomePath(user.role), label: `${user.role === 'ADMIN' ? 'Admin' : user.role === 'DRIVER' ? 'Driver' : 'Student'} Hub`, Icon: LayoutDashboard },
      ]
    : [
        { to: '/', label: 'Home', Icon: Compass, end: true },
        { to: '/login', label: 'Sign In', Icon: LogIn },
        { to: '/register', label: 'Student Sign Up', Icon: UserPlus },
      ];

  return (
    <div className="d-flex flex-column min-vh-100">
      <a href="#main-content" className="cs-skip-link">
        Skip to main content
      </a>

      <header className="cs-navbar sticky-top">
        <div className="container py-2 d-flex align-items-center justify-content-between gap-2">
          <Link
            to="/"
            className="d-flex align-items-center gap-2 text-white text-decoration-none"
            onClick={() => setMobileMenuOpen(false)}
          >
            <img
              src={SITE_CONFIG.brand.logoPath}
              alt={`${SITE_CONFIG.brand.name} logo`}
              className="rounded-3 flex-shrink-0 cs-brand-logo"
            />
            <div>
              <span className="fw-bold fs-5 d-block lh-1 cs-heading">{SITE_CONFIG.brand.name}</span>
              <span className="small opacity-75 cs-brand-subtitle">
                {SITE_CONFIG.brand.subtitle}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="d-none d-lg-flex align-items-center gap-2" aria-label="Primary navigation">
            {navItems.map(({ to, label, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `cs-nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}

            {isAuthenticated && (
              <button
                type="button"
                className="btn btn-outline-light btn-sm cs-btn-touch px-3"
                onClick={handleLogout}
              >
                <LogOut size={16} aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-outline-light btn-sm cs-btn-touch px-3"
              onClick={() => openGuide('tour')}
              aria-label="Open guided tour and map legend"
            >
              <HelpCircle size={16} aria-hidden="true" />
              <span>Guide</span>
            </button>

            <button
              type="button"
              className="btn btn-outline-light btn-sm cs-btn-touch px-3"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
              <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
          </nav>

          {/* Mobile & Tablet Controls */}
          <div className="d-flex d-lg-none align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-light cs-btn-touch"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="btn btn-outline-light cs-btn-touch"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Collapsible Mobile & Tablet Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            className="d-lg-none border-top border-light border-opacity-10 py-2"
            aria-label="Mobile navigation"
          >
            <div className="container d-flex flex-column gap-1">
              {navItems.map(({ to, label, Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => `cs-nav-link cs-btn-touch justify-content-start ${isActive ? 'active' : ''}`}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
              <button
                type="button"
                className="btn btn-outline-light cs-btn-touch justify-content-start mt-1"
                onClick={() => openGuide('tour')}
              >
                <HelpCircle size={18} aria-hidden="true" />
                <span>Guided Tour &amp; Map Legend</span>
              </button>
              {isAuthenticated && (
                <button
                  type="button"
                  className="btn btn-outline-light cs-btn-touch justify-content-start mt-1"
                  onClick={handleLogout}
                >
                  <LogOut size={18} aria-hidden="true" />
                  <span>Sign Out ({user.name})</span>
                </button>
              )}
            </div>
          </nav>
        )}
      </header>

      <main
        id="main-content"
        className={`flex-grow-1 ${isAuthenticated ? 'cs-main-with-bottom-nav' : ''}`}
      >
        <Outlet />
      </main>

      {/* Thumb-zone Mobile Bottom Navigation */}
      {isAuthenticated && (
        <nav className="cs-mobile-bottom-nav d-md-none" aria-label="Quick mobile navigation">
          <NavLink to="/" end className={({ isActive }) => `cs-mobile-nav-item ${isActive ? 'active' : ''}`}>
            <Compass size={18} aria-hidden="true" />
            <span>Home</span>
          </NavLink>
          <NavLink
            to={getRoleHomePath(user.role)}
            className={({ isActive }) => `cs-mobile-nav-item ${isActive ? 'active' : ''}`}
          >
            <LayoutDashboard size={18} aria-hidden="true" />
            <span>Dashboard</span>
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            className="cs-mobile-nav-item border-0 bg-transparent"
          >
            <LogOut size={18} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </nav>
      )}

      <footer className="border-top py-4 mt-auto cs-card border-0 rounded-0 shadow-none">
        <div className="container d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 small cs-text-muted">
          <div className="d-flex align-items-center gap-2">
            <img
              src={SITE_CONFIG.brand.logoPath}
              alt=""
              className="rounded-2 flex-shrink-0 cs-footer-logo"
            />
            <span>
              <strong className="text-body">{SITE_CONFIG.brand.name}</strong> — {SITE_CONFIG.brand.footerText}
            </span>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-3">
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-decoration-none link-info"
              onClick={() => openGuide('legend')}
            >
              Map Legend
            </button>
            <Link to={isAuthenticated ? getRoleHomePath(user.role) : '/login'} className="text-decoration-none cs-text-muted">
              {isAuthenticated ? 'Dashboard' : 'Portal Login'}
            </Link>
          </div>
        </div>
      </footer>

      <GuidedTourModal
        open={guideOpen}
        initialMode={guideMode}
        onClose={handleCloseGuide}
      />
    </div>
  );
}
