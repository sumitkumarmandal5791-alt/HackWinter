import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import welcome1Img from '../../assets/landing/welcome-1.jpg';
import welcome2Img from '../../assets/landing/welcome-2.jpg';
import welcome3Img from '../../assets/landing/welcome-3.jpg';
import welcome4Img from '../../assets/landing/welcome-4.jpg';
import styles from './ChristmasWelcomeSequence.module.css';

export const WELCOME_FRAMES = [
  {
    id: 'welcome-1',
    label: 'Frame 1: We are sooooo',
    caption: 'We are sooooo...',
    image: welcome1Img,
    alt: 'Deep burgundy Christmas welcome graphic with candle icon and white typography reading we are sooooo',
  },
  {
    id: 'welcome-2',
    label: 'Frame 2: Circular loop',
    caption: '...ooooooo...',
    image: welcome2Img,
    alt: 'Deep burgundy Christmas typography loop formed of circular white o characters',
  },
  {
    id: 'welcome-3',
    label: 'Frame 3: Swirling ribbon of letterpress rings',
    caption: '...ooooooo...',
    image: welcome3Img,
    alt: 'Deep burgundy Christmas swirling wave of circular white o characters',
  },
  {
    id: 'welcome-4',
    label: 'Frame 4: Glad that you are here',
    caption: "...oooo glad that you're here",
    image: welcome4Img,
    alt: 'Deep burgundy Christmas welcome finale with candle icon and white typography reading oooo glad that you are here',
  },
];

const AUTO_ADVANCE_MS = 2800;

export default function ChristmasWelcomeSequence() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % WELCOME_FRAMES.length);
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const currentFrame = WELCOME_FRAMES[activeIndex];

  const handlePrev = () => {
    setIsPlaying(false);
    setActiveIndex((prev) => (prev - 1 + WELCOME_FRAMES.length) % WELCOME_FRAMES.length);
  };

  const handleNext = () => {
    setIsPlaying(false);
    setActiveIndex((prev) => (prev + 1) % WELCOME_FRAMES.length);
  };

  return (
    <div className={styles.sequenceCol}>
      <div className={styles.headerBlock}>
        <span className={styles.eyebrow}>Holiday Welcome</span>
        <h2 className={styles.heading}>So glad that you&apos;re here!</h2>
        <p className={styles.lead} aria-live="polite">
          {currentFrame.caption}
        </p>
      </div>

      <div className={styles.viewerFrame}>
        <AnimatePresence mode="wait">
          <motion.div
            key={currentFrame.id}
            className={styles.motionSlide}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
            <img
              src={currentFrame.image}
              alt={currentFrame.alt}
              className={styles.mainImg}
              loading="lazy"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className={styles.stripGrid} role="tablist" aria-label="Christmas welcome sequence frames">
        {WELCOME_FRAMES.map((frame, idx) => {
          const selected = idx === activeIndex;
          return (
            <button
              key={frame.id}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-label={frame.label}
              onClick={() => {
                setIsPlaying(false);
                setActiveIndex(idx);
              }}
              className={`${styles.thumbBtn} ${selected ? styles.thumbBtnActive : ''}`}
            >
              <img
                src={frame.image}
                alt=""
                aria-hidden="true"
                className={styles.thumbImg}
                loading="lazy"
              />
            </button>
          );
        })}
      </div>

      <div className={styles.controlsRow}>
        <div className={styles.stepBtns}>
          <button
            type="button"
            onClick={handlePrev}
            className={styles.iconBtn}
            aria-label="Previous welcome frame"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className={styles.iconBtn}
            aria-label={isPlaying ? 'Pause welcome sequence' : 'Play welcome sequence'}
          >
            {isPlaying ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={handleNext}
            className={styles.iconBtn}
            aria-label="Next welcome frame"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>

        <span className={styles.stepCount}>
          {activeIndex + 1} / {WELCOME_FRAMES.length}
        </span>
      </div>
    </div>
  );
}
