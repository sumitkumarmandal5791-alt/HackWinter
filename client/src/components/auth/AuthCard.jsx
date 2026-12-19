import { Link } from 'react-router-dom';
import { ArrowLeft, Gift, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import styles from './AuthCard.module.css';

const HEADINGS = {
  login: {
    title: 'Welcome back',
    subtitle: 'Sign in to check your holiday exchanges and wishlists.',
  },
  register: {
    title: 'Create your account',
    subtitle: 'Join a Secret Santa group or host one in minutes.',
  },
  verify: {
    title: 'Verify your email',
    subtitle: 'Enter the 6-digit confirmation code sent to your inbox.',
  },
  forgot: {
    title: 'Reset your password',
    subtitle: 'We will send a verification code to your registered email.',
  },
  reset: {
    title: 'Set a new password',
    subtitle: 'Enter your code and choose a strong new password.',
  },
};

export default function AuthCard({ mode, onSwitchMode, children }) {
  const copy = HEADINGS[mode] || HEADINGS.login;

  return (
    <motion.div
      className={styles.card}
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className={styles.topRow}>
        <Link to="/" className={styles.backLink}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
        <span className={styles.sealChip}>
          <Gift size={13} aria-hidden="true" />
          <span>Holiday Post</span>
        </span>
      </div>

      <div className={styles.header}>
        <h1 className={styles.title}>{copy.title}</h1>
        <p className={styles.subtitle}>{copy.subtitle}</p>
      </div>

      {(mode === 'login' || mode === 'register') && (
        <div className={styles.modeTabs} role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => onSwitchMode('login')}
            className={`${styles.modeTab} ${mode === 'login' ? styles.modeTabActive : ''}`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => onSwitchMode('register')}
            className={`${styles.modeTab} ${mode === 'register' ? styles.modeTabActive : ''}`}
          >
            Create Account
          </button>
        </div>
      )}

      <motion.div
        key={mode}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        {children}
      </motion.div>

      <div className={styles.cognitoNote}>
        <ShieldCheck size={14} aria-hidden="true" />
        <span>Secured with Amazon Cognito authentication</span>
      </div>
    </motion.div>
  );
}
