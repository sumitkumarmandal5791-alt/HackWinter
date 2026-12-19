import { motion } from 'motion/react';
import styles from './Card.module.css';

export function Card({
  children,
  padded = true,
  interactive = false,
  as = 'div',
  className = '',
  ...props
}) {
  const Component = interactive && as === 'div' ? motion.div : as;
  const classes = [
    styles.card,
    padded ? styles.padded : '',
    interactive ? styles.interactive : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const motionProps =
    interactive && as === 'div'
      ? {
          whileHover: { y: -3 },
          whileTap: { scale: 0.99 },
          transition: { duration: 0.18, ease: 'easeOut' },
        }
      : {};

  return (
    <Component className={classes} {...motionProps} {...props}>
      {children}
    </Component>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={`${styles.header} ${className}`}>{children}</div>;
}

export function CardTitle({ children, as = 'h2', className = '' }) {
  const Heading = as;
  return <Heading className={`${styles.title} ${className}`}>{children}</Heading>;
}

export function CardDescription({ children, className = '' }) {
  return <p className={`${styles.description} ${className}`}>{children}</p>;
}
