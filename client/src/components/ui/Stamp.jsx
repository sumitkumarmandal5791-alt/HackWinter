import styles from './Stamp.module.css';

export default function Stamp({
  children,
  tone = 'postmark',
  tilt = 'left',
  className = '',
}) {
  const classes = [
    styles.stamp,
    styles[tone] || styles.postmark,
    tilt === 'right' ? styles.tiltRight : styles.tiltLeft,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <span className={classes}>{children}</span>;
}
