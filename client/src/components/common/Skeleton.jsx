import styles from './Skeleton.module.css';

export function SkeletonLine({ width = '100%', height = '14px', className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`${styles.skeleton} ${className}`}
      style={{ width, height }}
    />
  );
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div aria-hidden="true" className={styles.cardSkeleton}>
      <SkeletonLine width="55%" height="20px" />
      {Array.from({ length: lines }).map((_, idx) => (
        <SkeletonLine
          key={idx}
          width={idx === lines - 1 ? '40%' : '90%'}
          height="13px"
        />
      ))}
    </div>
  );
}
