import { Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import styles from './Button.module.css';

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  const isDisabled = disabled || loading;
  const classes = [
    styles.button,
    styles[variant] || styles.primary,
    styles[size] || styles.md,
    fullWidth ? styles.fullWidth : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <motion.button
      type={type}
      className={classes}
      disabled={isDisabled}
      whileHover={isDisabled ? undefined : { y: -1 }}
      whileTap={isDisabled ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.12 }}
      {...props}
    >
      {loading && <Loader2 size={16} className="spin" aria-hidden="true" />}
      {children}
    </motion.button>
  );
}
