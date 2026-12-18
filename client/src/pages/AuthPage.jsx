import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Alert, Button, Card, Input } from '../components/common';
import styles from './AuthPage.module.css';

const MODES = ['login', 'register', 'verify', 'forgot', 'reset'];

export default function AuthPage() {
  const {
    login,
    register,
    confirmRegistration,
    resendCode,
    requestPasswordReset,
    confirmPasswordReset,
    isConfigured,
    isDevPreview,
    enterDevPreview,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const redirectTo = location.state?.from || '/dashboard';

  const initialMode = searchParams.get('mode');
  const [mode, setMode] = useState(MODES.includes(initialMode) ? initialMode : 'login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [code, setCode] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (MODES.includes(paramMode)) {
      setMode(paramMode);
      setError('');
      setInfo('');
    }
  }, [searchParams]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setInfo('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Email address is required.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await login(cleanEmail, password);
        if (res?.nextStep?.signInStep === 'CONFIRM_SIGN_UP') {
          setMode('verify');
          setInfo('Your account needs email verification. Enter the code sent to your inbox.');
        } else {
          navigate(redirectTo, { replace: true });
        }
      } else if (mode === 'register') {
        if (!name.trim()) {
          setError('Full name is required.');
          setBusy(false);
          return;
        }
        const res = await register({ email: cleanEmail, password, name: name.trim() });
        if (res.isSignUpComplete) {
          await login(cleanEmail, password);
          navigate(redirectTo, { replace: true });
        } else {
          setMode('verify');
          setInfo('Verification code sent to your email. Enter it below to finish signing up.');
        }
      } else if (mode === 'verify') {
        await confirmRegistration(cleanEmail, code.trim());
        if (password) {
          await login(cleanEmail, password);
          navigate(redirectTo, { replace: true });
        } else {
          setMode('login');
          setInfo('Email verified. Please sign in with your password.');
        }
      } else if (mode === 'forgot') {
        await requestPasswordReset(cleanEmail);
        setMode('reset');
        setInfo('Password reset code sent to your email.');
      } else if (mode === 'reset') {
        await confirmPasswordReset(cleanEmail, code.trim(), newPassword);
        setMode('login');
        setCode('');
        setNewPassword('');
        setInfo('Password updated. Sign in with your new password.');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setError('');
    setInfo('');
    try {
      await resendCode(email.trim());
      setInfo('A new verification code has been sent.');
    } catch (err) {
      setError(err.message || 'Could not resend verification code.');
    }
  }

  return (
    <div className={styles.page}>
      <Card className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>
            {mode === 'login' && 'Welcome back'}
            {mode === 'register' && 'Create your account'}
            {mode === 'verify' && 'Verify your email'}
            {mode === 'forgot' && 'Reset your password'}
            {mode === 'reset' && 'Set a new password'}
          </h1>
          <p className={styles.subtitle}>
            Secured with Amazon Cognito authentication
          </p>
        </div>

        {(mode === 'login' || mode === 'register') && (
          <div className={styles.tabs} role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`${styles.tab} ${mode === 'login' ? styles.tabActive : ''}`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`${styles.tab} ${mode === 'register' ? styles.tabActive : ''}`}
            >
              Create Account
            </button>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {!isConfigured && (
            <Alert tone="warning">
              Configure <code>VITE_COGNITO_USER_POOL_ID</code> and{' '}
              <code>VITE_COGNITO_CLIENT_ID</code> in <code>client/.env</code> to enable Cognito.
            </Alert>
          )}
          {error && <Alert tone="error">{error}</Alert>}
          {info && <Alert tone="success">{info}</Alert>}
        </div>

        <form onSubmit={handleSubmit} className={styles.form} style={{ marginTop: '1rem' }}>
          {mode === 'register' && (
            <Input
              id="auth-name"
              label="Full Name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
            />
          )}

          <Input
            id="auth-email"
            label="Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />

          {(mode === 'login' || mode === 'register') && (
            <Input
              id="auth-password"
              label="Password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              hint={
                mode === 'register'
                  ? 'Include uppercase, lowercase, and at least one number.'
                  : undefined
              }
            />
          )}

          {(mode === 'verify' || mode === 'reset') && (
            <Input
              id="auth-code"
              label="Verification Code"
              type="text"
              mono
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="6-digit code"
            />
          )}

          {mode === 'reset' && (
            <Input
              id="auth-new-password"
              label="New Password"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />
          )}

          {mode === 'login' && (
            <div className={styles.linksRow}>
              <button
                type="button"
                className={styles.textBtn}
                onClick={() => switchMode('forgot')}
              >
                Forgot password?
              </button>
              <button
                type="button"
                className={styles.textBtn}
                onClick={() => switchMode('verify')}
              >
                Have a verification code?
              </button>
            </div>
          )}

          <Button type="submit" loading={busy} fullWidth disabled={!isConfigured}>
            {mode === 'login' && 'Sign In'}
            {mode === 'register' && 'Create Account'}
            {mode === 'verify' && 'Verify Email'}
            {mode === 'forgot' && 'Send Reset Code'}
            {mode === 'reset' && 'Update Password'}
          </Button>
        </form>

        {(mode === 'verify' || mode === 'forgot' || mode === 'reset') && (
          <div className={styles.footerActions}>
            {mode === 'verify' && (
              <div style={{ marginBottom: '0.6rem' }}>
                <button type="button" className={styles.textBtn} onClick={handleResend}>
                  Resend verification code
                </button>
              </div>
            )}
            <button type="button" className={styles.textBtn} onClick={() => switchMode('login')}>
              Back to Sign In
            </button>
          </div>
        )}

        {isDevPreview && (
          <div className={styles.footerActions} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <Alert tone="warning">
              <strong>Local DEV Preview Mode active</strong> (automatically disabled in production builds).
            </Alert>
            <Button
              variant="secondary"
              fullWidth
              onClick={async () => {
                await enterDevPreview({ seedSample: false });
                navigate(redirectTo, { replace: true });
              }}
            >
              Enter Empty Preview Dashboard
            </Button>
            <Button
              variant="festive"
              fullWidth
              onClick={async () => {
                await enterDevPreview({ seedSample: true });
                navigate(redirectTo, { replace: true });
              }}
            >
              Preview with 3-Person Sample Event
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
