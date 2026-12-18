import styles from './Button.module.css';

export default function Button({
  children,
  variant = 'primary',
  size = 'default',
  fullWidth = false,
  type = 'button',
  className = '',
  ...props
}) {
  const classes = [
    styles.button,
    styles[variant] || styles.primary,
    size === 'compact' ? styles.compact : '',
    fullWidth ? styles.fullWidth : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
