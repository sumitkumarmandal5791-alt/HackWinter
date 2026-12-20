import { Link } from 'react-router-dom';
import { PlusCircle, Ticket, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import welcomeSantaImg from '../../assets/illustrations/welcome-santa.webp';
import { Button } from '../common';
import styles from './WelcomeBanner.module.css';

export default function WelcomeBanner({ activeCount = 0, nextEventName = '' }) {
  const subtitle =
    activeCount > 0
      ? `You have ${activeCount} active Secret Santa ${activeCount === 1 ? 'exchange' : 'exchanges'}${nextEventName ? `, including ${nextEventName}` : ''}. Keep your wishlist updated before names are drawn.`
      : 'Start a festive gift exchange with friends, family, or teammates, or enter an invite code to join one.';

  return (
    <motion.section
      className={styles.banner}
      aria-label="Secret Santa welcome banner"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className={styles.copyCol}>
        <span className={styles.eyebrow}>
          <Sparkles size={13} aria-hidden="true" />
          Season&apos;s Greetings
        </span>

        <h2 className={styles.title}>Your Secret Santa</h2>
        <p className={styles.subtitle}>{subtitle}</p>

        <div className={styles.ctaRow}>
          <Link to="/events/new">
            <Button variant="primary" size="md">
              <PlusCircle size={16} aria-hidden="true" />
              Create Exchange
            </Button>
          </Link>
          <Link to="/join">
            <Button variant="secondary" size="md" className={styles.joinBtn}>
              <Ticket size={16} aria-hidden="true" />
              Join with Code
            </Button>
          </Link>
        </div>
      </div>

      <div className={styles.artCol}>
        <img
          src={welcomeSantaImg}
          alt="Festive Santa beside a decorated Christmas tree"
          className={styles.artImg}
        />
      </div>
    </motion.section>
  );
}
