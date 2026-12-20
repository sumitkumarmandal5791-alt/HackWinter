import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Gift,
  Home,
  CalendarDays,
  PlusCircle,
  Ticket,
  Heart,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { api } from '../api/apiClient';
import { useAuth } from '../auth/AuthContext';
import { useToast } from '../context/ToastContext';
import sidebarTreeImg from '../assets/illustrations/sidebar-tree.png';
import { Alert, Avatar } from '../components/common';
import styles from './AppLayout.module.css';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/events', label: 'My Events', icon: CalendarDays, end: true },
  { to: '/events/new', label: 'Create Event', icon: PlusCircle },
  { to: '/join', label: 'Join Event', icon: Ticket },
  { to: '/events?view=wishlists', label: 'Wishlist', icon: Heart, matchSearch: '?view=wishlists' },
  { to: '/profile', label: 'Settings', icon: Settings },
];

function SidebarContent({ user, logout, onNavigate }) {
  const location = useLocation();

  return (
    <>
      <Link to="/" className={styles.brand} onClick={onNavigate} title="Go to Landing Page">
        <span className={styles.brandIcon}>
          <Gift size={18} aria-hidden="true" />
        </span>
        <span className={styles.brandText}>
          <span className={styles.brandName}>Secret Santa</span>
          <span className={styles.brandTag}>Sorted</span>
        </span>
      </Link>

      <nav aria-label="Application navigation" className={styles.navList}>
        {NAV_ITEMS.map(({ to, label, icon: Icon, end, matchSearch }) => {
          const isWishlistItem = Boolean(matchSearch);
          const customActive = isWishlistItem
            ? location.pathname === '/events' && location.search === matchSearch
            : to === '/events'
              ? location.pathname === '/events' && location.search !== '?view=wishlists'
              : undefined;

          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) => {
                const active = customActive !== undefined ? customActive : isActive;
                return `${styles.navItem} ${active ? styles.navItemActive : ''}`;
              }}
            >
              <motion.span
                className={styles.navItemInner}
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{label}</span>
              </motion.span>
            </NavLink>
          );
        })}
      </nav>

      <div className={styles.sidebarFooter}>
        <div className={styles.profileTreeCard}>
          <img
            src={sidebarTreeImg}
            alt=""
            aria-hidden="true"
            className={styles.footerTreeImg}
          />

          {user && (
            <Link to="/profile" className={styles.userCard} onClick={onNavigate}>
              <Avatar name={user.name || user.email} size="sm" />
              <div className={styles.userMeta}>
                <div className={styles.userName}>{user.name || 'Secret Santa Member'}</div>
                {user.email && <span className={styles.userEmail}>{user.email}</span>}
              </div>
            </Link>
          )}

          <button type="button" onClick={logout} className={styles.logoutBtn}>
            <LogOut size={15} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </>
  );
}

export default function AppLayout({ children }) {
  const { user, logout, isConfigured } = useAuth();
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const eventStatesRef = useRef(null);

  useEffect(() => {
    if (!user || typeof api?.listEvents !== 'function') return undefined;
    let active = true;
    let syncing = false;

    async function checkLiveDrawUpdates(announce) {
      if (syncing || !active) return;
      syncing = true;
      try {
        const res = await api.listEvents();
        if (!active) return;
        const list = res?.events || [];
        if (announce && eventStatesRef.current) {
          for (const ev of list) {
            const prev = eventStatesRef.current.get(ev.eventId);
            if (prev && prev.status === 'OPEN' && ev.status === 'DRAWN') {
              showToast(`Secret Santa draw revealed for "${ev.name}"! Open the event to see your match.`);
            } else if (
              prev &&
              ev.lastRematchedAt &&
              ev.lastRematchedAt !== prev.lastRematchedAt
            ) {
              showToast(`"${ev.name}" assignments updated after a withdrawal!`, 'info');
            }
          }
        }
        eventStatesRef.current = new Map(
          list.map((ev) => [
            ev.eventId,
            { status: ev.status, lastRematchedAt: ev.lastRematchedAt || null },
          ])
        );
      } catch {
        // Silent background check; per-page views handle explicit error states
      } finally {
        syncing = false;
      }
    }

    checkLiveDrawUpdates(false);
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        checkLiveDrawUpdates(true);
      }
    }, 5000);
    const onVisible = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        checkLiveDrawUpdates(true);
      }
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [user, showToast]);

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <SidebarContent user={user} logout={logout} />
      </aside>

      <div className={styles.contentCol}>
        <header className={styles.mobileBar}>
          <Link to="/" className={styles.mobileBrand} title="Go to Landing Page">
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
              <div className={styles.drawerCloseRow}>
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
