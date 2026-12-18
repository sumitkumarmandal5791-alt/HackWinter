import styles from './Tag.module.css';

/**
 * Tactile kraft or paper parcel/tag card with optional punched brass eyelet & twine.
 */
export default function Tag({
  children,
  surface = 'paper',
  punched = true,
  as = 'section',
  className = '',
  ...props
}) {
  const Container = as;
  const classes = [
    styles.tag,
    surface === 'kraft' ? styles.kraft : styles.paper,
    punched ? styles.withHole : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Container className={classes} {...props}>
      {punched && (
        <span aria-hidden="true" className={styles.eyeletRow}>
          <span className={styles.eyelet} />
          <span className={styles.twine} />
        </span>
      )}
      {children}
    </Container>
  );
}
