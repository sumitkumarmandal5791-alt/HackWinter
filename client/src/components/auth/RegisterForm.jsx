import PasswordInput from './PasswordInput';
import styles from './AuthCard.module.css';

export default function RegisterForm({
  name,
  onNameChange,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  confirmPassword,
  onConfirmPasswordChange,
  confirmError,
  busy,
  isConfigured,
  onSwitchToLogin,
  onSubmit,
}) {
  return (
    <form onSubmit={onSubmit} className={styles.form}>
      <div className={styles.fieldGroup}>
        <label htmlFor="auth-name" className={styles.fieldLabel}>
          Full Name
        </label>
        <input
          id="auth-name"
          type="text"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="Alex Rivera"
          className={styles.textInput}
        />
      </div>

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
        autoComplete="new-password"
        value={password}
        onChange={(e) => onPasswordChange(e.target.value)}
        placeholder="Minimum 8 characters"
        hint="Include uppercase, lowercase, and at least one number."
      />

      <PasswordInput
        id="auth-confirm-password"
        label="Confirm Password"
        required
        minLength={8}
        autoComplete="new-password"
        value={confirmPassword}
        onChange={(e) => onConfirmPasswordChange(e.target.value)}
        placeholder="Re-enter your password"
        error={confirmError}
      />

      <button
        type="submit"
        disabled={!isConfigured || busy}
        className={styles.primaryBtn}
      >
        {busy ? 'Creating account…' : 'Create Account'}
      </button>

      <div className={styles.auxCenter}>
        <span className={styles.switchCopy}>
          Already have an account?{' '}
          <button type="button" className={styles.linkBtnBold} onClick={onSwitchToLogin}>
            Sign In
          </button>
        </span>
      </div>
    </form>
  );
}
