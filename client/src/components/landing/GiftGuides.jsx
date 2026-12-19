import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import coverImg from '../../assets/landing/gift-guide-cover.jpg';
import forHerImg from '../../assets/landing/gift-guide-for-her.jpg';
import forHimImg from '../../assets/landing/gift-guide-for-him.jpg';
import theHostImg from '../../assets/landing/gift-guide-the-host.jpg';
import GiftGuideViewer from './GiftGuideViewer';
import styles from './GiftGuides.module.css';

export const GIFT_GUIDE_SLIDES = [
  {
    id: 'cover',
    title: 'Gift Guides',
    subtitle: 'Curated Christmas gift catalogues by recipient',
    actionHint: 'Explore For Her',
    image: coverImg,
    backdrop: '#5A060D',
    alt: 'Deep burgundy Gift Guides cover featuring Santa white glove',
  },
  {
    id: 'for-her',
    title: 'For Her',
    subtitle: 'Perfume, apothecary candle, jewellery & winter accessories',
    actionHint: 'Next: For Him',
    image: forHerImg,
    backdrop: '#BD554D',
    alt: 'For Her gift guide showcasing perfume, candle, jewellery case, diffuser, and throw',
  },
  {
    id: 'for-him',
    title: 'For Him',
    subtitle: 'Books, collectibles, barware & keepsakes',
    actionHint: 'Next: The Host',
    image: forHimImg,
    backdrop: '#847664',
    alt: 'For Him gift guide showcasing cigar book, football statue, pillow, and cocktail book',
  },
  {
    id: 'the-host',
    title: 'The Host',
    subtitle: 'Dish towels, home fragrance, glassware & table sets',
    actionHint: 'Back to Cover',
    image: theHostImg,
    backdrop: '#A6B6C1',
    alt: 'The Host gift guide showcasing dish towel set, home fragrance, wine glasses, and vases',
  },
];

const TRANSITION_LOCK_MS = 220;

export default function GiftGuides() {
  const [activeIndex, setActiveIndex] = useState(0);
  const lockRef = useRef(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const moveTo = useCallback((computeNext) => {
    if (lockRef.current) return;
    lockRef.current = true;
    setActiveIndex((prev) => computeNext(prev));
    timerRef.current = setTimeout(() => {
      lockRef.current = false;
    }, TRANSITION_LOCK_MS);
  }, []);

  const handleNext = () => {
    moveTo((prev) => (prev + 1) % GIFT_GUIDE_SLIDES.length);
  };

  const handlePrev = () => {
    moveTo((prev) => (prev - 1 + GIFT_GUIDE_SLIDES.length) % GIFT_GUIDE_SLIDES.length);
  };

  const handleReset = () => {
    moveTo(() => 0);
  };

  const currentSlide = GIFT_GUIDE_SLIDES[activeIndex];

  return (
    <div id="gift-guides" className={styles.guidesCol}>
      <div className={styles.headerRow}>
        <div>
          <span className={styles.eyebrow}>Holiday Catalogue</span>
          <h2 className={styles.heading}>{currentSlide.title}</h2>
          <p className={styles.subtitle}>{currentSlide.subtitle}</p>
        </div>

        <span className={styles.stepCounter} aria-live="polite">
          {activeIndex + 1} / {GIFT_GUIDE_SLIDES.length}
        </span>
      </div>

      <GiftGuideViewer slide={currentSlide} onAdvance={handleNext} />

      <div className={styles.controlsBar}>
        <div className={styles.navButtons}>
          <button
            type="button"
            onClick={handlePrev}
            className={styles.navBtn}
            aria-label="Previous gift guide"
          >
            <ChevronLeft size={18} aria-hidden="true" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            className={`${styles.navBtn} ${styles.navBtnPrimary}`}
            aria-label="Next gift guide"
          >
            <span>Next</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.dotsRow} role="tablist" aria-label="Gift guide pages">
          {GIFT_GUIDE_SLIDES.map((slide, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={slide.title}
                onClick={() => moveTo(() => idx)}
                className={`${styles.dotBtn} ${isSelected ? styles.dotBtnActive : ''}`}
              >
                <span className={styles.dotIndicator} aria-hidden="true" />
              </button>
            );
          })}
        </div>

        {activeIndex > 0 && (
          <button
            type="button"
            onClick={handleReset}
            className={styles.resetBtn}
            aria-label="Return to Gift Guides cover"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Cover</span>
          </button>
        )}
      </div>
    </div>
  );
}
