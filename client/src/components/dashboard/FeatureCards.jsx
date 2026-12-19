import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import cardCreateImg from '../../assets/illustrations/card-create.jpg';
import cardJoinImg from '../../assets/illustrations/card-join.jpg';
import cardWishlistImg from '../../assets/illustrations/card-wishlist.jpg';
import { cardInteractiveMotion } from '../../animations/motion/variants';
import styles from './FeatureCards.module.css';

const FEATURES = [
  {
    key: 'create',
    title: 'Create an Exchange',
    description: 'Set budget, dates, and invite your group in seconds.',
    to: '/events/new',
    image: cardCreateImg,
    imageAlt: 'Santa riding a scooter carrying gifts',
    toneClass: styles.tonePink,
  },
  {
    key: 'join',
    title: 'Join an Exchange',
    description: 'Enter your invite code to step into a friend group.',
    to: '/join',
    image: cardJoinImg,
    imageAlt: 'Reindeer and snowman holding a gift envelope',
    toneClass: styles.toneSage,
  },
  {
    key: 'wishlist',
    title: 'My Wishlist',
    description: 'Share gift ideas and links privately for your Santa.',
    to: '/events?view=wishlists',
    image: cardWishlistImg,
    imageAlt: 'Christmas snow globe ornament',
    toneClass: styles.toneCream,
  },
];

export default function FeatureCards() {
  return (
    <section aria-label="Quick actions" className={styles.grid}>
      {FEATURES.map(({ key, title, description, to, image, imageAlt, toneClass }) => (
        <motion.div
          key={key}
          className={styles.cardWrap}
          {...cardInteractiveMotion}
        >
          <Link to={to} className={`${styles.card} ${toneClass}`}>
            <div className={styles.thumbBox}>
              <img src={image} alt={imageAlt} className={styles.thumb} loading="lazy" />
            </div>
            <div className={styles.body}>
              <div className={styles.titleRow}>
                <h3 className={styles.title}>{title}</h3>
                <ArrowRight size={16} className={styles.arrow} aria-hidden="true" />
              </div>
              <p className={styles.description}>{description}</p>
            </div>
          </Link>
        </motion.div>
      ))}
    </section>
  );
}
