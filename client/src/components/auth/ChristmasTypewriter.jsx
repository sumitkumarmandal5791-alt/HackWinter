import { useEffect, useRef, useState } from 'react';
import { TreePine } from 'lucide-react';
import typewriterImg from '../../assets/auth/burgundy-typewriter.webp';
import { gsap, prefersReducedMotion, runScopedGsap } from '../../animations/gsap/scrollHelpers';
import styles from './ChristmasTypewriter.module.css';

const FULL_HEADING = 'CHRISTMAS WISHLIST';
const FULL_SUBTITLE = 'Secret Santa, Sorted · 2026';

export default function ChristmasTypewriter() {
  const scopeRef = useRef(null);
  const reduced = prefersReducedMotion();

  const [typedChars, setTypedChars] = useState(() => (reduced ? FULL_HEADING.length : 0));
  const [showSubtitle, setShowSubtitle] = useState(() => reduced);

  useEffect(() => {
    const cleanGsap = runScopedGsap(scopeRef, () => {
      if (scopeRef.current) {
        gsap.fromTo(
          scopeRef.current,
          { y: 26, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.9, delay: 0.2, ease: 'power3.out' }
        );
      }
    });

    if (reduced) {
      setTypedChars(FULL_HEADING.length);
      setShowSubtitle(true);
      return cleanGsap;
    }

    let current = 0;
    let subtitleTimer = null;
    const typeTimer = setInterval(() => {
      current += 1;
      setTypedChars(current);
      if (current >= FULL_HEADING.length) {
        clearInterval(typeTimer);
        subtitleTimer = setTimeout(() => setShowSubtitle(true), 280);
      }
    }, 85);

    return () => {
      cleanGsap();
      clearInterval(typeTimer);
      if (subtitleTimer) clearTimeout(subtitleTimer);
    };
  }, [reduced]);

  const displayedHeading = FULL_HEADING.slice(0, typedChars);

  return (
    <div ref={scopeRef} className={styles.wrap} data-tw="root">
      <div className={styles.typewriterBox}>
        <img
          src={typewriterImg}
          alt="Vintage burgundy typewriter holding a Christmas Wishlist sheet"
          className={styles.typewriterImg}
        />

        <div className={styles.paperOverlay} aria-live="polite">
          <div className={styles.typedTitle}>
            <span>{displayedHeading}</span>
            <span
              className={`${styles.cursor} ${reduced ? styles.cursorHidden : ''}`}
              aria-hidden="true"
            />
          </div>

          {showSubtitle && (
            <div className={styles.typedSub}>
              <TreePine size={13} className={styles.pineIcon} aria-hidden="true" />
              <span>{FULL_SUBTITLE}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
