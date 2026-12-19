import styles from './EmptyState.module.css';

export default function EmptyState({ icon: Icon, illustration, title, description, action }) {
  return (
    <div className={styles.box}>
      {illustration ? (
        <img
          src={illustration}
          alt=""
          aria-hidden="true"
          loading="lazy"
          style={{ width: '96px', height: '96px', objectFit: 'cover', borderRadius: '14px' }}
        />
      ) : (
        Icon && (
          <div className={styles.iconWrap}>
            <Icon size={22} aria-hidden="true" />
          </div>
        )
      )}
      <h3 className={styles.title}>{title}</h3>
      {description && <p className={styles.desc}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
