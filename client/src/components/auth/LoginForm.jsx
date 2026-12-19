import PasswordInput from './PasswordInput';
import styles from './AuthCard.module.css';

export default function LoginForm({
  email,
  onEmailChange,
  password,
  onPasswordChange,
  rememberMe,
  onRememberMeChange,
  busy,
  isConfigured,
  onForgotClick,
  onVerifyClick,
  onSwitchToRegister,
  onSubmit,
}) {
  return (
    <form onSubmit={onSubmit} className={styles.form}>
      <div className={styles.fieldGroup}>
        <label htmlFor="auth-email" className={styles.fieldLabel}>
          Email Address
        </label>
        <input
          id="auth-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="you@example.com"
          className={styles.textInput}
        />
      </div>

      <PasswordInput
        id="auth-password"
        label="Password"
        required
        minLength={8}
        autoComplete="current-password"
        value={password}
        onChange={(e) => onPasswordChange(e.target.value)}
        placeholder="Minimum 8 characters"
      />

      <div className={styles.optionsRow}>
        <label className={styles.rememberLabel}>
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => onRememberMeChange(e.target.checked)}
            className={styles.rememberCheck}
          />
          <span>Remember me</span>
        </label>

        <button type="button" className={styles.linkBtn} onClick={onForgotClick}>
          Forgot password?
        </button>
      </div>

      <button
        type="submit"
        disabled={!isConfigured || busy}
        className={styles.primaryBtn}
      >
        {busy ? 'Signing in…' : 'Sign In'}
      </button>

      <div className={styles.auxRow}>
        <button type="button" className={styles.linkBtn} onClick={onVerifyClick}>
          Have a verification code?
        </button>
        <span className={styles.switchCopy}>
          New to Secret Santa?{' '}
          <button type="button" className={styles.linkBtnBold} onClick={onSwitchToRegister}>
            Register
          </button>
        </span>
      </div>
    </form>
  );
}
