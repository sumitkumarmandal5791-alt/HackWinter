import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Gift,
  LayoutDashboard,
  CalendarDays,
  PlusCircle,
  Ticket,
  User,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Alert, Button } from '../components/common';
import styles from './AppLayout.module.css';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/events', label: 'My Events', icon: CalendarDays },
  { to: '/events/new', label: 'Create Event', icon: PlusCircle },
  { to: '/join', label: 'Join Event', icon: Ticket },
  { to: '/profile', label: 'Profile', icon: User },
];

function SidebarContent({ user, logout, onNavigate }) {
  return (
    <>
      <Link to="/dashboard" className={styles.brand} onClick={onNavigate}>
        <span className={styles.brandIcon}>
          <Gift size={18} aria-hidden="true" />
        </span>
        <span>Secret Santa, Sorted</span>
      </Link>

      <nav aria-label="Application navigation" className={styles.navList}>
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/events'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
            }
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className={styles.sidebarFooter}>
        {user?.email && <span className={styles.userEmail}>{user.email}</span>}
        <Button variant="ghost" size="sm" fullWidth onClick={logout}>
          <LogOut size={16} aria-hidden="true" />
          Sign Out
        </Button>
      </div>
    </>
  );
}

export default function AppLayout({ children }) {
  const { user, logout, isConfigured } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <SidebarContent user={user} logout={logout} />
      </aside>

      <div className={styles.contentCol}>
        <header className={styles.mobileBar}>
          <Link to="/dashboard" className={styles.brand} style={{ padding: 0 }}>
            <span className={styles.brandIcon}>
              <Gift size={18} aria-hidden="true" />
            </span>
            <span>Secret Santa, Sorted</span>
          </Link>

          <button
            type="button"
            aria-label="Open menu"
            className={styles.menuBtn}
            onClick={() => setDrawerOpen(true)}
          >
            <Menu size={20} />
          </button>
        </header>

        {drawerOpen && (
          <div
            className={styles.mobileDrawerBackdrop}
            onClick={(e) => {
              if (e.target === e.currentTarget) setDrawerOpen(false);
            }}
          >
            <div className={styles.mobileDrawer}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
                <button
                  type="button"
                  aria-label="Close menu"
                  className={styles.menuBtn}
                  onClick={() => setDrawerOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>
              <SidebarContent
                user={user}
                logout={logout}
                onNavigate={() => setDrawerOpen(false)}
              />
            </div>
          </div>
        )}

        {!isConfigured && (
          <div className={styles.configNotice}>
            <Alert tone="warning">
              <strong>Backend not connected:</strong> Set <code>VITE_AWS_REGION</code>,{' '}
              <code>VITE_COGNITO_USER_POOL_ID</code>, <code>VITE_COGNITO_CLIENT_ID</code>, and{' '}
              <code>VITE_API_URL</code> in <code>client/.env</code> to enable Cognito login and API
              calls.
            </Alert>
          </div>
        )}

        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
