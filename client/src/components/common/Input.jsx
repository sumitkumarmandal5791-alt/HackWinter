import styles from './Input.module.css';

export default function Input({
  id,
  label,
  hint,
  error,
  as = 'input',
  mono = false,
  className = '',
  children,
  ...props
}) {
  const Control = as;
  const classes = [
    styles.control,
    as === 'textarea' ? styles.textarea : '',
    mono ? styles.mono : '',
    error ? styles.controlError : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={styles.wrapper}>
      {label && (
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
      )}
      <Control id={id} className={classes} aria-invalid={error ? 'true' : undefined} {...props}>
        {children}
      </Control>
      {hint && !error && <span className={styles.hint}>{hint}</span>}
      {error && (
        <span role="alert" className={styles.error}>
          {error}
        </span>
      )}
    </div>
  );
}
