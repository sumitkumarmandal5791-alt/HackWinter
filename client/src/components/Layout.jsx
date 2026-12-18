import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Button, PostmarkIcon } from './ui';
import styles from './Layout.module.css';

export default function Layout({ children }) {
  const { user, logout, isConfigured } = useAuth();

  return (
    <div className={styles.shell}>
      {/* SVG feTurbulence paper grain overlay (zero image downloads) */}
      <svg
        data-testid="paper-grain"
        className="paper-grain-overlay"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="post-office-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.78"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#post-office-grain)" />
      </svg>

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            <span className={styles.brandMark}>
              <PostmarkIcon size={34} />
            </span>
            <span>
              <span className={styles.brandTitle}>Secret Santa, Sorted</span>
              <span className={styles.brandSub}>Holiday Post Office</span>
            </span>
          </Link>

          {user ? (
            <nav aria-label="Primary" className={styles.nav}>
              <NavLink
                to="/events"
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                }
              >
                My Events
              </NavLink>
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                }
              >
                Profile
              </NavLink>
              <Button variant="outline" size="compact" onClick={logout}>
                Sign Out
              </Button>
            </nav>
          ) : (
            <nav aria-label="Guest" className={styles.nav}>
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                }
              >
                Log In
              </NavLink>
            </nav>
          )}
        </div>
      </header>

      {!isConfigured && (
        <div role="alert" className={styles.configBanner}>
          <div className={styles.configBannerInner}>
            <strong>Counter notice:</strong> Set{' '}
            <code>VITE_AWS_REGION</code>, <code>VITE_COGNITO_USER_POOL_ID</code>,{' '}
            <code>VITE_COGNITO_CLIENT_ID</code>, and <code>VITE_API_URL</code> in{' '}
            <code>client/.env</code> after deploying the SAM backend.
          </div>
        </div>
      )}

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        Secret Santa, Sorted · Sealed envelopes, private wishlists, zero match leaks
      </footer>
    </div>
  );
}
