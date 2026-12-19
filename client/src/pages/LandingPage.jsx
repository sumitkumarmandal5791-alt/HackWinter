import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../auth/AuthContext';
import { runScopedGsap } from '../animations/gsap/scrollHelpers';
import { pageVariants } from '../animations/motion/variants';
import {
  ChristmasHero,
  ChristmasWelcomeSequence,
  ChristmasWishlistCTA,
  GiftGuides,
  SecretSantaShowcase,
} from '../components/landing';
import styles from './LandingPage.module.css';

export default function LandingPage() {
  const { user } = useAuth();
  const rootRef = useRef(null);

  useEffect(() => {
    return runScopedGsap(rootRef, (gsap) => {
      // Gentle one-shot entrance for the Hero question and single greeting CTA card
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
      tl.fromTo(
        '[data-gsap="hero-question"]',
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.55 }
      ).fromTo(
        '[data-gsap="hero-cta-card"]',
        { opacity: 0, y: 20, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.55 },
        '-=0.35'
      );

      // Scroll-triggered section reveals for Sections 2 and 3
      gsap.utils.toArray('[data-gsap="reveal-section"]').forEach((section) => {
        gsap.fromTo(
          section,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 85%',
              once: true,
            },
          }
        );
      });
    });
  }, []);

  return (
    <motion.div
      ref={rootRef}
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* Section 1: Ribbon Hero with Question and Single Clickable Card */}
      <ChristmasHero />

      {/* Section 2: Secret Santa, Sorted Showcase + Interactive Gift Guides */}
      <section
        id="secret-santa-showcase"
        data-gsap="reveal-section"
        className={styles.middleSection}
        aria-label="Secret Santa Organizer Showcase and Gift Guides"
      >
        <div className={styles.middleContainer}>
          <div className={styles.middleGrid}>
            <SecretSantaShowcase />
            <GiftGuides />
          </div>
        </div>
      </section>

      {/* Section 3: Christmas Welcome Sequence + Christmas Wishlist CTA */}
      <section
        id="welcome-wishlist"
        data-gsap="reveal-section"
        className={styles.bottomSection}
        aria-label="Holiday Welcome Sequence and Wishlist"
      >
        <div className={styles.bottomContainer}>
          <div className={styles.bottomGrid}>
            <ChristmasWelcomeSequence />
            <ChristmasWishlistCTA user={user} />
          </div>
        </div>
      </section>
    </motion.div>
  );
}
