import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Gift,
  ShieldCheck,
  Globe,
  SlidersHorizontal,
  RefreshCw,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button, Card } from '../components/common';
import heroImage from '../assets/secret-santa-hero.jpg';
import styles from './LandingPage.module.css';

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [inviteCode, setInviteCode] = useState('');

  function handleQuickJoin(e) {
    e.preventDefault();
    const raw = inviteCode.trim();
    if (!raw) {
      navigate('/join');
      return;
    }
    const match = raw.match(/\/join\/([^/?#]+)/i);
    const code = match ? match[1] : raw;
    navigate(`/join/${encodeURIComponent(code)}`);
  }

  return (
    <div>
      {/* Hero */}
      <section className={`${styles.section} ${styles.hero}`}>
        <div>
          <span className={styles.eyebrow}>
            <Gift size={14} aria-hidden="true" />
            Holiday Gift Exchange Platform
          </span>
          <h1 className={styles.heroTitle}>
            Secret Santa, organized privately across every city.
          </h1>
          <p className={styles.heroLead}>
            Create an exchange in seconds, collect private wishlists, set exclusion rules, and
            reveal matches one participant at a time — without exposing assignments to anyone.
          </p>

          <div className={styles.ctaGroup}>
            <Link to={user ? '/events/new' : '/auth?mode=register'}>
              <Button size="lg">
                Create Event
                <ArrowRight size={17} aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/join">
              <Button variant="secondary" size="lg">
                Join Event
              </Button>
            </Link>
          </div>

          <form onSubmit={handleQuickJoin} className={styles.joinBox}>
            <label htmlFor="hero-invite-input" className="sr-only">
              Invitation code or link
            </label>
            <input
              id="hero-invite-input"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="Have an invite code? Paste it here"
              className={styles.joinInput}
            />
            <Button type="submit" variant="festive">
              Join
            </Button>
          </form>
        </div>

        <div className={styles.heroMediaWrap}>
          <div className={styles.heroImageFrame}>
            <img
              src={heroImage}
              alt="Secret Santa illustration inviting friends and family to exchange gifts"
              className={styles.heroImage}
            />
          </div>
          <div className={styles.heroCaptionBar}>
            <span className={styles.captionItem}>
              <Lock size={14} aria-hidden="true" />
              Private Cognito matches
            </span>
            <span className={styles.captionItem}>
              <SlidersHorizontal size={14} aria-hidden="true" />
              Exclusion rules
            </span>
            <span className={styles.captionItem}>
              <RefreshCw size={14} aria-hidden="true" />
              Safe rematching
            </span>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className={styles.band}>
        <div className={styles.section}>
          <div className={styles.sectionHeading}>
            <h2 className={styles.sectionTitle}>How It Works</h2>
            <p className={styles.sectionSub}>
              Three clear steps from invitation link to private gift reveal.
            </p>
          </div>

          <div className={styles.grid3}>
            <Card>
              <span className={styles.stepNum}>1</span>
              <h3 className={styles.cardHeading}>Create &amp; Invite</h3>
              <p className={styles.cardBody}>
                Set your event budget, registration deadline, and exchange date, then share a
                unique invite link with your group.
              </p>
            </Card>
            <Card>
              <span className={styles.stepNum}>2</span>
              <h3 className={styles.cardHeading}>Wishlists &amp; Exclusions</h3>
              <p className={styles.cardBody}>
                Participants add private gift ideas and city info while the organizer configures
                couples or past-match exclusions.
              </p>
            </Card>
            <Card>
              <span className={styles.stepNum}>3</span>
              <h3 className={styles.cardHeading}>Draw &amp; Private Reveal</h3>
              <p className={styles.cardBody}>
                Run a verified cycle draw in the backend. Each person sees only their own recipient
                and that recipient&apos;s wishlist.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Features Overview */}
      <section className={styles.section}>
        <div className={styles.sectionHeading}>
          <h2 className={styles.sectionTitle}>Built for Real Group Exchanges</h2>
          <p className={styles.sectionSub}>
            Designed around fairness, cross-city gifting, and strict backend privacy.
          </p>
        </div>

        <div className={styles.grid2}>
          <Card>
            <div className={styles.featureRow}>
              <span className={styles.featureIcon}>
                <ShieldCheck size={20} aria-hidden="true" />
              </span>
              <div>
                <h3 className={styles.cardHeading}>Zero-Leak Assignment Isolation</h3>
                <p className={styles.cardBody}>
                  Even the event organizer cannot browse who drew whom. Matches are stored in an
                  IAM-isolated table and returned only to the verified giver.
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <div className={styles.featureRow}>
              <span className={styles.featureIcon}>
                <Globe size={20} aria-hidden="true" />
              </span>
              <div>
                <h3 className={styles.cardHeading}>Cross-City Gift Planning</h3>
                <p className={styles.cardBody}>
                  Participants include their city and optional product links so remote teammates and
                  friends can ship gifts smoothly.
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <div className={styles.featureRow}>
              <span className={`${styles.featureIcon} ${styles.featureIconRed}`}>
                <SlidersHorizontal size={20} aria-hidden="true" />
              </span>
              <div>
                <h3 className={styles.cardHeading}>Smart Constraint Validation</h3>
                <p className={styles.cardBody}>
                  Detects impossible exclusion combinations upfront instead of ever generating
                  self-matches or invalid pairings.
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <div className={styles.featureRow}>
              <span className={`${styles.featureIcon} ${styles.featureIconRed}`}>
                <RefreshCw size={20} aria-hidden="true" />
              </span>
              <div>
                <h3 className={styles.cardHeading}>Controlled Late-Dropout Rematching</h3>
                <p className={styles.cardBody}>
                  If someone withdraws after the draw, the backend repairs only the affected link
                  in an atomic transaction without exposing other pairs.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
