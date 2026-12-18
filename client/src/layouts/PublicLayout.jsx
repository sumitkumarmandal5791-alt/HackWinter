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
            {user ? (
              <Link to="/dashboard">
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/auth">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/auth?mode=register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span>Secret Santa, Sorted · Built for HackWinter 2026</span>
          <span>Privacy-first matching · Cognito &amp; AWS Serverless</span>
        </div>
      </footer>
    </div>
  );
}
