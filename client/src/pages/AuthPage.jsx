import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
  AuthCard,
  AuthLayout,
  LoginForm,
  PasswordInput,
  RegisterForm,
} from '../components/auth';
import { Alert, Button } from '../components/common';
import cardStyles from '../components/auth/AuthCard.module.css';
import styles from './AuthPage.module.css';

const MODES = ['login', 'register', 'verify', 'forgot', 'reset'];
const REMEMBERED_EMAIL_KEY = 'secret_santa_remembered_email';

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
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY));
    } catch {
      return false;
    }
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmError, setConfirmError] = useState('');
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
      setConfirmError('');
    }
  }, [searchParams]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setInfo('');
    setConfirmError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setConfirmError('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Email address is required.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Full name is required.');
        return;
      }
      if (password !== confirmPassword) {
        setConfirmError('Passwords do not match.');
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        try {
          if (rememberMe) {
            localStorage.setItem(REMEMBERED_EMAIL_KEY, cleanEmail);
          } else {
            localStorage.removeItem(REMEMBERED_EMAIL_KEY);
          }
        } catch {
          // ignore storage errors
        }

        const res = await login(cleanEmail, password);
        if (res?.nextStep?.signInStep === 'CONFIRM_SIGN_UP') {
          setMode('verify');
          setInfo('Your account needs email verification. Enter the code sent to your inbox.');
        } else {
          navigate(redirectTo, { replace: true });
        }
      } else if (mode === 'register') {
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
    <AuthLayout>
      <AuthCard mode={mode} onSwitchMode={switchMode}>
        {(error || info || !isConfigured) && (
          <div className={styles.alertStack}>
            {!isConfigured && (
              <Alert tone="warning">
                Configure <code>VITE_COGNITO_USER_POOL_ID</code> and{' '}
                <code>VITE_COGNITO_CLIENT_ID</code> in <code>client/.env</code> to enable Cognito.
              </Alert>
            )}
            {error && <Alert tone="error">{error}</Alert>}
            {info && <Alert tone="success">{info}</Alert>}
          </div>
        )}

        {mode === 'login' && (
          <LoginForm
            email={email}
            onEmailChange={setEmail}
            password={password}
            onPasswordChange={setPassword}
            rememberMe={rememberMe}
            onRememberMeChange={setRememberMe}
            busy={busy}
            isConfigured={isConfigured}
            onForgotClick={() => switchMode('forgot')}
            onVerifyClick={() => switchMode('verify')}
            onSwitchToRegister={() => switchMode('register')}
            onSubmit={handleSubmit}
          />
        )}

        {mode === 'register' && (
          <RegisterForm
            name={name}
            onNameChange={setName}
            email={email}
            onEmailChange={setEmail}
            password={password}
            onPasswordChange={(val) => {
              setPassword(val);
              if (confirmError) setConfirmError('');
            }}
            confirmPassword={confirmPassword}
            onConfirmPasswordChange={(val) => {
              setConfirmPassword(val);
              if (confirmError) setConfirmError('');
            }}
            confirmError={confirmError}
            busy={busy}
            isConfigured={isConfigured}
            onSwitchToLogin={() => switchMode('login')}
            onSubmit={handleSubmit}
          />
        )}

        {(mode === 'verify' || mode === 'forgot' || mode === 'reset') && (
          <>
            <form onSubmit={handleSubmit} className={cardStyles.form}>
              <div className={cardStyles.fieldGroup}>
                <label htmlFor="auth-email" className={cardStyles.fieldLabel}>
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={cardStyles.textInput}
                />
              </div>

              {(mode === 'verify' || mode === 'reset') && (
                <div className={cardStyles.fieldGroup}>
                  <label htmlFor="auth-code" className={cardStyles.fieldLabel}>
                    Verification Code
                  </label>
                  <input
                    id="auth-code"
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="6-digit code"
                    className={`${cardStyles.textInput} ${cardStyles.monoInput}`}
                  />
                </div>
              )}

              {mode === 'reset' && (
                <PasswordInput
                  id="auth-new-password"
                  label="New Password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                />
              )}

              <button
                type="submit"
                disabled={!isConfigured || busy}
                className={cardStyles.primaryBtn}
              >
                {mode === 'verify' && (busy ? 'Verifying…' : 'Verify Email')}
                {mode === 'forgot' && (busy ? 'Sending…' : 'Send Reset Code')}
                {mode === 'reset' && (busy ? 'Updating…' : 'Update Password')}
              </button>
            </form>

            <div className={styles.footerActions}>
              {mode === 'verify' && (
                <div className={styles.resendWrap}>
                  <button type="button" className={cardStyles.linkBtn} onClick={handleResend}>
                    Resend verification code
                  </button>
                </div>
              )}
              <button
                type="button"
                className={cardStyles.linkBtn}
                onClick={() => switchMode('login')}
              >
                Back to Sign In
              </button>
            </div>
          </>
        )}

        {isDevPreview && (
          <div className={`${styles.footerActions} ${styles.devPreviewBox}`}>
            <Alert tone="warning">
              <strong>Local DEV Preview Mode active</strong> (disabled in production builds).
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
      </AuthCard>
    </AuthLayout>
  );
}
