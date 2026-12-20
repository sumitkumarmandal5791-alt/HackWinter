import { useEffect, useRef } from 'react';
import rotaryDialImg from '../../assets/auth/rotary-dial.webp';
import receiverImg from '../../assets/auth/telephone-receiver.png';
import { gsap, prefersReducedMotion, runScopedGsap } from '../../animations/gsap/scrollHelpers';
import styles from './VintageTelephone.module.css';

const DIAL_PLATES = [
  { id: 'hole-top-right', label: '★', style: { top: '16.2%', left: '61.5%' } },
  { id: 'hole-upper-left', label: '5', style: { top: '27.2%', left: '22.8%' } },
  { id: 'hole-mid-left', label: '6', style: { top: '63.6%', left: '16.4%' } },
  { id: 'hole-bottom', label: '1', style: { top: '85.2%', left: '43.4%' } },
];

export default function VintageTelephone({ compact = false }) {
  const scopeRef = useRef(null);
  const receiverRef = useRef(null);
  const dialRef = useRef(null);

  useEffect(() => {
    return runScopedGsap(scopeRef, () => {
      if (scopeRef.current) {
        gsap.fromTo(
          scopeRef.current,
          { y: -28, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.85, ease: 'power3.out' }
        );
      }

      if (receiverRef.current) {
        gsap.to(receiverRef.current, {
          rotation: 2.8,
          transformOrigin: '50% 0%',
          duration: 2.8,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }
    });
  }, []);

  function handleDialSpin() {
    if (!dialRef.current || prefersReducedMotion()) return;
    gsap.killTweensOf(dialRef.current);
    gsap
      .timeline()
      .to(dialRef.current, { rotation: 26, duration: 0.35, ease: 'power2.out' })
      .to(dialRef.current, { rotation: 0, duration: 0.65, ease: 'elastic.out(1, 0.5)' });
  }

  return (
    <div
      ref={scopeRef}
      className={`${styles.stage} ${compact ? styles.compact : ''}`}
      data-tel="wrapper"
    >
      <div className={styles.ivoryFrame}>
        <div
          ref={receiverRef}
          className={styles.receiverAnchor}
          data-tel="receiver"
          aria-hidden="true"
        >
          <img
            src={receiverImg}
            alt=""
            className={styles.receiverImg}
          />
        </div>

        <button
          type="button"
          className={styles.dialButton}
          onClick={handleDialSpin}
          onMouseEnter={handleDialSpin}
          aria-label="Vintage rotary telephone dial — click to turn dial"
        >
          <div ref={dialRef} className={styles.dialRotor}>
            <img
              src={rotaryDialImg}
              alt="Burgundy vintage rotary telephone dial"
              className={styles.dialImg}
            />
            {DIAL_PLATES.map((plate) => (
              <span
                key={plate.id}
                className={styles.holePlate}
                style={plate.style}
                aria-hidden="true"
              >
                {plate.label}
              </span>
            ))}
          </div>

          <div className={styles.centerPlate} aria-hidden="true">
            <span className={styles.centerScript}>Darling...</span>
            <span className={styles.centerHeadline}>
              Secret Santa,
              <br />
              <strong>Sorted</strong>
            </span>
          </div>
        </button>
      </div>
    </div>
  );
}
