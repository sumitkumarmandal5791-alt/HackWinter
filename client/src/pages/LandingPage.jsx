import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Gift,
  Globe,
  Lock,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../auth/AuthContext';
import { runScopedGsap } from '../animations/gsap/scrollHelpers';
import { pageVariants } from '../animations/motion/variants';
import { Button, Card } from '../components/common';
import Snowfall from '../components/animations/Snowfall';
import createImg from '../assets/illustrations/card-create.jpg';
import joinImg from '../assets/illustrations/card-join.jpg';
import wishlistImg from '../assets/illustrations/card-wishlist.jpg';
import styles from './LandingPage.module.css';

const STARS = [
  { x: 8, y: 14, r: 1.5 },
  { x: 18, y: 8, r: 1 },
  { x: 26, y: 24, r: 1.8 },
  { x: 35, y: 11, r: 1.2 },
  { x: 44, y: 6, r: 1.4 },
  { x: 60, y: 9, r: 1.6 },
  { x: 71, y: 18, r: 1.1 },
  { x: 80, y: 8, r: 1.8 },
  { x: 90, y: 15, r: 1.3 },
  { x: 14, y: 36, r: 1.2 },
  { x: 84, y: 34, r: 1.5 },
  { x: 93, y: 27, r: 1.1 },
];

const WHY_ITEMS = [
  {
    icon: Lock,
    title: 'Private Wishlists',
    desc: 'Each person curates gift hints seen only by their assigned Secret Santa after the draw.',
    tone: 'red',
  },
  {
    icon: Shuffle,
    title: 'Smart Matching',
    desc: 'Hamiltonian cycle generation guarantees everyone gives once, receives once, and never draws themselves.',
    tone: 'forest',
  },
  {
    icon: SlidersHorizontal,
    title: 'Exclusion Rules',
    desc: 'Keep couples, siblings, or last year’s pairings apart — with impossible-rule detection built in.',
    tone: 'red',
  },
  {
    icon: Globe,
    title: 'Cross-City Exchanges',
    desc: 'Display participant cities and gift budgets clearly so remote friends ship on time.',
    tone: 'forest',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Assignment Reveals',
    desc: 'Assignments are isolated in DynamoDB; even the organizer never sees who drew whom.',
    tone: 'red',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const rootRef = useRef(null);

  useEffect(() => {
    return runScopedGsap(rootRef, (gsap, _ScrollTrigger, { isMobile }) => {
      // Hero entrance timeline
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.fromTo(
        '[data-gsap="moon"]',
        { scale: 0.9, opacity: 0 },
        { scale: 1, opacity: 1, duration: 1.1 }
      )
        .fromTo(
          '[data-gsap="hero-stagger"]',
          { y: 22, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7, stagger: 0.1 },
          '-=0.75'
        );

      // Gentle sleigh glide across the glowing moon
      gsap.fromTo(
        '[data-gsap="sleigh"]',
        { xPercent: -48, y: 10 },
        {
          xPercent: 48,
          y: -10,
          duration: 18,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        }
      );

      // Subtle scroll cue pulse
      gsap.to('[data-gsap="scroll-cue"]', {
        y: 6,
        duration: 1.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      // Scroll-triggered parallax across sky/mountain layers (desktop only for mobile smoothness)
      if (!isMobile) {
        gsap.to('[data-gsap="moon"]', {
          y: 60,
          ease: 'none',
          scrollTrigger: {
            trigger: '[data-gsap="hero-section"]',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
        gsap.to('[data-gsap="mountains"]', {
          y: 35,
          ease: 'none',
          scrollTrigger: {
            trigger: '[data-gsap="hero-section"]',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      // Scroll-triggered section card reveals
      gsap.utils.toArray('[data-gsap="reveal-section"]').forEach((section) => {
        gsap.fromTo(
          section,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 84%',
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
      {/* Cinematic Midnight-Blue Christmas Hero */}
      <section data-gsap="hero-section" className={styles.hero}>
        <Snowfall desktopCount={28} mobileCount={14} />

        {/* Starry Sky */}
        <svg
          className={styles.starsLayer}
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {STARS.map((s, idx) => (
            <circle key={idx} cx={s.x} cy={s.y} r={s.r * 0.14} fill="#FFF9F2" opacity="0.78" />
          ))}
        </svg>

        {/* Glowing Full Moon */}
        <div data-gsap="moon" className={styles.moonWrap} aria-hidden="true">
          <svg viewBox="0 0 240 240" width="100%" height="100%">
            <defs>
              <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF9F2" stopOpacity="1" />
                <stop offset="68%" stopColor="#F4E3C9" stopOpacity="0.95" />
                <stop offset="82%" stopColor="#FFF9F2" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#101B32" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="120" cy="120" r="118" fill="url(#moonHalo)" />
            <circle cx="120" cy="120" r="82" fill="#FFF9F2" />
            <circle cx="96" cy="98" r="14" fill="#E9E8E5" opacity="0.45" />
            <circle cx="142" cy="134" r="19" fill="#E9E8E5" opacity="0.35" />
          </svg>
        </div>

        {/* Drifting Cloud Silhouette */}
        <svg
          className={styles.cloudsLayer}
          viewBox="0 0 1200 220"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 170 Q130 110 260 155 Q370 120 470 165 L470 220 L0 220 Z"
            fill="#1D2F52"
            opacity="0.52"
          />
          <path
            d="M740 140 Q880 85 1010 130 Q1110 95 1200 135 L1200 220 L740 220 Z"
            fill="#1D2F52"
            opacity="0.45"
          />
        </svg>

        {/* Santa's Sleigh & Reindeer Crossing the Moon */}
        <div data-gsap="sleigh" className={styles.sleighWrap} aria-hidden="true">
          <svg viewBox="0 0 360 80" width="100%" height="100%" fill="#101B32">
            {/* Sleigh + Santa */}
            <path d="M22 52h44c8 0 14-5 16-12l3-8h-9l-3 7H35l-4-11h-9l5 16c-4 1-7 4-7 8h2Zm2 6h48c6 0 11-3 13-8h-5c-2 3-5 4-9 4H24v4Z" />
            <circle cx="48" cy="28" r="7" />
            <path d="M41 25l8-8 6 7-14 1Z" />
            {/* Reins */}
            <path d="M84 40c42 4 86 2 162-6" stroke="#101B32" strokeWidth="1.5" fill="none" />
            {/* Reindeer silhouettes */}
            <path d="M168 42c6-3 12-3 18 0l5-6 3 2-3 6 4 6-3 2-5-5-14 1-4 7-3-1 3-7-4-5Zm46-4c6-3 12-3 18 0l5-6 3 2-3 6 4 6-3 2-5-5-14 1-4 7-3-1 3-7-4-5Zm46-4c6-3 12-3 18 0l5-6 3 2-3 6 4 6-3 2-5-5-14 1-4 7-3-1 3-7-4-5Z" />
          </svg>
        </div>

        {/* Snow-Capped Mountains */}
        <svg
          data-gsap="mountains"
          className={styles.mountainsLayer}
          viewBox="0 0 1440 260"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 260 L0 190 L160 80 L310 185 L490 62 L690 195 L880 78 L1080 180 L1270 70 L1440 165 L1440 260 Z"
            fill="#1B2D4D"
          />
          <path
            d="M160 80 L120 120 L158 112 L195 128 Z M490 62 L442 110 L488 102 L532 118 Z M880 78 L835 122 L880 112 L922 128 Z M1270 70 L1228 114 L1272 106 L1312 120 Z"
            fill="#E9E8E5"
            opacity="0.72"
          />
        </svg>

        {/* Pine Forest Silhouette */}
        <svg
          className={styles.forestLayer}
          viewBox="0 0 1440 180"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 180 L0 140 L35 90 L70 140 L95 72 L130 142 L170 84 L210 146 L255 68 L295 144 L340 96 L385 148 L435 82 L475 145 L530 98 L585 148 L645 78 L690 148 L750 92 L805 150 L865 74 L915 148 L975 96 L1030 150 L1095 82 L1145 148 L1210 70 L1260 145 L1320 92 L1375 144 L1410 88 L1440 135 L1440 180 Z"
            fill="#101B32"
          />
        </svg>

        {/* Hero Foreground Copy & CTAs */}
        <div className={styles.heroContent}>
          <span data-gsap="hero-stagger" className={styles.heroKicker}>
            Secret Santa, Sorted
          </span>
          <h1 data-gsap="hero-stagger" className={styles.heroTitle}>
            Make Christmas More Magical.
          </h1>
          <p data-gsap="hero-stagger" className={styles.heroSub}>
            Bring your favourite people together. We&apos;ll handle the mystery of Secret Santa.
          </p>

          <div data-gsap="hero-stagger" className={styles.heroCtas}>
            <Link to={user ? '/events/new' : '/auth?mode=register'}>
              <Button variant="festive" size="lg">
                Create Your Exchange
                <ArrowRight size={17} aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/join">
              <Button variant="secondary" size="lg" className={styles.joinOutlineBtn}>
                Join an Exchange
              </Button>
            </Link>
          </div>
        </div>

        <a href="#how-it-works" data-gsap="scroll-cue" className={styles.scrollCue}>
          <span>Scroll for a surprise</span>
          <ChevronDown size={18} aria-hidden="true" />
        </a>
      </section>

      {/* Section 1: How It Works */}
      <section id="how-it-works" data-gsap="reveal-section" className={styles.band}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionEyebrow}>Simple Three-Step Flow</span>
          <h2 className={styles.sectionTitle}>How It Works</h2>
          <p className={styles.sectionLead}>
            From setting your gift budget to unwrapping your secret match privately.
          </p>
        </div>

        <div className={styles.stepsGrid}>
          <Card interactive className={styles.stepCard}>
            <img
              src={createImg}
              alt="Santa carrying a gift on a scooter"
              loading="lazy"
              className={styles.stepIllustration}
            />
            <span className={styles.stepTag}>Step 1</span>
            <h3 className={styles.stepTitle}>Create an event</h3>
            <p className={styles.stepDesc}>
              Set your exchange name, budget, registration deadline, and gift exchange date in
              moments.
            </p>
          </Card>

          <Card interactive className={styles.stepCard}>
            <img
              src={joinImg}
              alt="Reindeer and snowman holding an invitation envelope"
              loading="lazy"
              className={styles.stepIllustration}
            />
            <span className={styles.stepTag}>Step 2</span>
            <h3 className={styles.stepTitle}>Invite your friends</h3>
            <p className={styles.stepDesc}>
              Share your unique invite link so friends and family across cities can join and add
              private wishlists.
            </p>
          </Card>

          <Card interactive className={styles.stepCard}>
            <img
              src={wishlistImg}
              alt="Festive snow globe holding a holiday gift"
              loading="lazy"
              className={styles.stepIllustration}
            />
            <span className={styles.stepTag}>Step 3</span>
            <h3 className={styles.stepTitle}>Discover your Secret Santa</h3>
            <p className={styles.stepDesc}>
              Run a verified draw respecting exclusions, then reveal only your own recipient and
              wishlist.
            </p>
          </Card>
        </div>
      </section>

      {/* Section 2: Why Secret Santa, Sorted? */}
      <section id="why-sorted" data-gsap="reveal-section" className={styles.pinkBand}>
        <div className={styles.band}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionEyebrow}>Built for Real Exchanges</span>
            <h2 className={styles.sectionTitle}>Why Secret Santa, Sorted?</h2>
            <p className={styles.sectionLead}>
              Designed to protect the surprise and handle real-life group changes gracefully.
            </p>
          </div>

          <div className={styles.whyGrid}>
            {WHY_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} interactive>
                  <div className={styles.whyItem}>
                    <span
                      className={`${styles.whyIcon} ${
                        item.tone === 'forest' ? styles.whyIconForest : ''
                      }`}
                    >
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className={styles.stepTitle}>{item.title}</h3>
                      <p className={styles.stepDesc} style={{ marginTop: '0.3rem' }}>
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Final CTA */}
      <section data-gsap="reveal-section" className={styles.band}>
        <div className={styles.finalCtaCard}>
          <Gift size={32} aria-hidden="true" />
          <h2 className={styles.finalTitle}>Ready to make someone&apos;s Christmas special?</h2>
          <p className={styles.finalSub}>
            Start your exchange now or enter an invitation code to join your group.
          </p>
          <div className={styles.heroCtas}>
            <Link to={user ? '/events/new' : '/auth?mode=register'}>
              <Button variant="festive" size="lg">
                Create an Event
              </Button>
            </Link>
            <Link to="/join">
              <Button variant="secondary" size="lg" className={styles.joinOutlineBtn}>
                Join an Event
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
