import styles from './Ticket.module.css';

export default function Ticket({ label, value, meta, action, className = '' }) {
  return (
    <div className={`${styles.ticket} ${className}`}>
      <div className={styles.header}>
        {label && <span className={styles.label}>{label}</span>}
        {action}
      </div>
      {value && <div className={styles.code}>{value}</div>}
      {meta && <div className={styles.meta}>{meta}</div>}
    </div>
  );
}
