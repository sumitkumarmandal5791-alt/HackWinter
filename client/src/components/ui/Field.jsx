import styles from './Field.module.css';

export default function Field({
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
  const controlClasses = [styles.input, mono ? styles.mono : '', className].filter(Boolean).join(' ');

  return (
    <div className={styles.field}>
      {label && (
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
      )}
      <Control id={id} className={controlClasses} aria-invalid={error ? 'true' : undefined} {...props}>
        {children}
      </Control>
      {hint && !error && <p className={styles.hint}>{hint}</p>}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
