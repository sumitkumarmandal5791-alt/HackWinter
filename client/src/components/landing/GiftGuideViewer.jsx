import { AnimatePresence, motion } from 'motion/react';
import styles from './GiftGuides.module.css';

export default function GiftGuideViewer({ slide, onAdvance }) {
  return (
    <div
      className={styles.stageCard}
      style={{ backgroundColor: slide.backdrop }}
    >
      <button
        type="button"
        onClick={onAdvance}
        className={styles.stageButton}
        aria-label={`${slide.title} — ${slide.actionHint}`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            className={styles.slideFrame}
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            <img
              src={slide.image}
              alt={slide.alt}
              className={styles.slideImage}
              loading="lazy"
            />
          </motion.div>
        </AnimatePresence>

        <span className={styles.stageCta}>{slide.actionHint}</span>
      </button>
    </div>
  );
}
