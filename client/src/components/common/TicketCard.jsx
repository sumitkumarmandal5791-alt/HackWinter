import { motion, useReducedMotion } from 'motion/react';
import styles from './TicketCard.module.css';

const STUB_TONE_CLASS = {
  pink: styles.stubPink,
  sage: styles.stubSage,
  cream: styles.stubCream,
  rose: styles.stubRose,
  parchment: styles.stubParchment,
};

const STUB_SIZE_CLASS = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
};

/**
 * Vintage Christmas admission-ticket card shell.
 * Left zone houses vertically centred content; right stub houses an original festive illustration
 * behind semicircular cutouts and a perforated tear seam.
 */
export default function TicketCard({
  children,
  illustration,
  illustrationAlt = '',
  stubTone = 'pink',
  stubLabel,
  stubBarcode = true,
  stubSize = 'md',
  surface = 'ivory', // 'ivory' | 'white'
  interactive = false,
  as = 'div',
  className = '',
  contentClassName = '',
  stubClassName = '',
  ...props
}) {
  const prefersReducedMotion = useReducedMotion();
  const Wrapper = interactive && as === 'div' ? motion.div : as;

  const shadowClasses = [
    styles.ticketShadow,
    interactive ? styles.interactive : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const bodyClasses = [
    styles.ticketBody,
    STUB_SIZE_CLASS[stubSize] || styles.sizeMd,
    surface === 'white' ? styles.surfaceWhite : styles.surfaceIvory,
    !illustration ? styles.noStub : '',
  ]
    .filter(Boolean)
    .join(' ');

  const stubClasses = [
    styles.stubCol,
    STUB_TONE_CLASS[stubTone] || styles.stubPink,
    stubClassName,
  ]
    .filter(Boolean)
    .join(' ');

  const motionProps =
    interactive && as === 'div' && !prefersReducedMotion
      ? {
          whileHover: { y: -3 },
          whileTap: { scale: 0.992 },
          transition: { duration: 0.18, ease: 'easeOut' },
        }
      : {};

  return (
    <Wrapper className={shadowClasses} {...motionProps} {...props}>
      <div className={bodyClasses}>
        <span className={styles.innerFrame} aria-hidden="true" />

        <div className={`${styles.contentCol} ${contentClassName}`}>{children}</div>

        {illustration && (
          <div className={stubClasses}>
            <div className={styles.perforation} aria-hidden="true" />
            <div className={styles.illustrationSlot}>
              <img
                src={illustration}
                alt={illustrationAlt}
                aria-hidden={illustrationAlt ? undefined : 'true'}
                className={styles.illustrationImg}
                loading="lazy"
              />
            </div>
            {(stubLabel || stubBarcode) && (
              <div className={styles.stubFooter} aria-hidden="true">
                {stubLabel && <span className={styles.stubLabel}>{stubLabel}</span>}
                {stubBarcode && <span className={styles.barcode} />}
              </div>
            )}
          </div>
        )}
      </div>
    </Wrapper>
  );
}
