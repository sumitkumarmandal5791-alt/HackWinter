import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import winterStreetBg from '../assets/landing/winter-street-bg.webp';
import heroRulesImg from '../assets/landing/hero-rules.jpg';
import { runScopedGsap } from '../animations/gsap/scrollHelpers';
import { pageVariants } from '../animations/motion/variants';
import { Button } from '../components/common';
import styles from './HowItWorksPage.module.css';

export default function HowItWorksPage() {
  const rootRef = useRef(null);

  useEffect(() => {
    return runScopedGsap(rootRef, (gsap) => {
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
      tl.fromTo(
        '[data-gsap="rules-backdrop"]',
        { opacity: 0, scale: 0.98 },
        { opacity: 1, scale: 1, duration: 0.55 }
      ).fromTo(
        '[data-gsap="rules-overlay"]',
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.55 },
        '-=0.3'
      );
    });
  }, []);

  return (
    <motion.div
      ref={rootRef}
      className={styles.page}
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      <div className={styles.container}>
        <div className={styles.topRow}>
          <Link to="/" className={styles.backLink}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>

        <header className={styles.header}>
          <span className={styles.eyebrow}>The Organiser&apos;s Guide</span>
          <h1 className={styles.heading}>How It Works</h1>
          <p className={styles.subheading}>
            Five golden rules for running Secret Santa smoothly — from setting the budget to
            unwrapping your match.
          </p>
        </header>

        {/* Winter street background with the Rules poster aligned directly over the swatch band */}
        <section className={styles.stageWrap} aria-label="Secret Santa Organiser Rules">
          <div data-gsap="rules-backdrop" className={styles.stageFrame}>
            <img
              src={winterStreetBg}
              alt="Snowy Christmas street illuminated by warm shopfronts, Christmas tree, and starry night sky"
              className={styles.backdropImg}
            />

            <div data-gsap="rules-overlay" className={styles.rulesOverlayWrap}>
              <motion.figure
                className={styles.rulesOverlay}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
              >
                <img
                  src={heroRulesImg}
                  alt="How to run Secret Santa without a single sulk: 1. Agree the budget, 2. Collect wish lists, 3. Draw names fairly, 4. Set a deadline, 5. Make the reveal a game"
                  className={styles.rulesImg}
                />
              </motion.figure>
            </div>
          </div>
        </section>

        <div className={styles.actionsBar}>
          <Link to="/events/new">
            <Button variant="festive" size="lg">
              <span>Create Your Exchange</span>
              <ArrowRight size={17} aria-hidden="true" />
            </Button>
          </Link>
          <Link to="/join">
            <Button variant="secondary" size="lg" className={styles.joinBtn}>
              Join an Exchange
            </Button>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
