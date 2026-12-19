import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import heroRibbonBg from '../../assets/landing/hero-ribbon-bg.jpg';
import styles from './ChristmasHero.module.css';

export default function ChristmasHero() {
  return (
    <section
      data-gsap="hero-section"
      className={styles.heroSection}
      aria-label="Are You The Secret Santa"
    >
      {/* Full-width Christmas satin ribbon & bow background anchored seamlessly along the hero base */}
      <div className={styles.ribbonBackdrop} aria-hidden="true">
        <div className={styles.ribbonBand} />
        <img src={heroRibbonBg} alt="" className={styles.ribbonBowImg} />
      </div>

      {/* Centered Hero Visual Hierarchy: Question -> Single Clickable Greeting Card */}
      <div className={styles.heroContent}>
        <h1
          data-gsap="hero-question"
          className={styles.mainQuestion}
          aria-label="ARE YOU THE SECRET SANTA?"
        >
          <span className={styles.questionTop}>ARE YOU THE</span>
          <span className={styles.questionScript}>Secret Santa?</span>
        </h1>

        <motion.div
          data-gsap="hero-cta-card"
          className={styles.cardWrap}
          whileHover={{ scale: 1.02, y: -4 }}
          whileTap={{ scale: 0.99 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          <Link
            to="/events/new"
            className={styles.greetingCard}
            aria-label="Happy Christmas 2026 — Make This Year Magical. Create an exchange."
          >
            <span className={styles.cardAccentLine} aria-hidden="true" />
            <span className={styles.greetingTitle}>HAPPY CHRISTMAS 2026</span>
            <span className={styles.greetingSubtitle}>MAKE THIS YEAR MAGICAL</span>
            <span className={styles.cardAction}>
              <span>Create Your Exchange</span>
              <ArrowRight size={15} aria-hidden="true" />
            </span>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
