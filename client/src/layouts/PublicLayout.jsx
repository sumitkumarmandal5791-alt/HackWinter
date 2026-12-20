import { Link } from 'react-router-dom';
import { Gift } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/common';
import styles from './PublicLayout.module.css';

export default function PublicLayout({ children }) {
  const { user } = useAuth();

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            <span className={styles.brandIcon}>
              <Gift size={18} aria-hidden="true" />
            </span>
            <span>Secret Santa, Sorted</span>
          </Link>

          <nav aria-label="Public navigation" className={styles.nav}>
            <Link to="/how-it-works" className={styles.navLink}>
              How It Works
            </Link>
            <a href="/#secret-santa-showcase" className={styles.navLink}>
              Features
            </a>
            {user ? (
              <Link to="/dashboard">
                <Button variant="festive" size="sm">
                  Open Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/auth">
                  <Button variant="ghost" size="sm" className={styles.ghostLight}>
                    Sign In
                  </Button>
                </Link>
                <Link to="/auth?mode=register">
                  <Button variant="festive" size="sm">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div>
            <div className={styles.footerBrand}>Secret Santa, Sorted</div>
            <p className={styles.footerAbout}>
              Privacy-preserving holiday gift exchange organizer for friends, families, and
              cross-city teams. Built for Amazon HackWinter 2026.
            </p>
          </div>

          <div className={styles.footerLinksCol}>
            <span className={styles.footerColTitle}>Navigation</span>
            <Link to="/how-it-works">How It Works</Link>
            <a href="/#secret-santa-showcase">Gift Guides &amp; Showcase</a>
            <Link to="/join">Join an Exchange</Link>
            <Link to="/auth?mode=register">Create Account</Link>
          </div>

          <div className={styles.footerLinksCol}>
            <span className={styles.footerColTitle}>Privacy &amp; Safety</span>
            <span>Private Encrypted Sign-In</span>
            <span>Hidden Secret Matches</span>
            <span>Graceful Dropout Rematching</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
