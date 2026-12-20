import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import cardCreateImg from '../../assets/illustrations/card-create.webp';
import cardJoinImg from '../../assets/illustrations/card-join.webp';
import cardWishlistImg from '../../assets/illustrations/card-wishlist.webp';
import { TicketCard } from '../common';
import styles from './FeatureCards.module.css';

const FEATURES = [
  {
    key: 'create',
    title: 'Create an Exchange',
    description: 'Set budget, dates, and invite your group in seconds.',
    to: '/events/new',
    image: cardCreateImg,
    imageAlt: 'Santa riding a scooter carrying gifts',
    stubTone: 'pink',
    stubLabel: 'CREATE',
  },
  {
    key: 'join',
    title: 'Join an Exchange',
    description: 'Enter your invite code to step into a friend group.',
    to: '/join',
    image: cardJoinImg,
    imageAlt: 'Reindeer and snowman holding a gift envelope',
    stubTone: 'sage',
    stubLabel: 'JOIN',
  },
  {
    key: 'wishlist',
    title: 'My Wishlist',
    description: 'Share gift ideas and links privately for your Santa.',
    to: '/events?view=wishlists',
    image: cardWishlistImg,
    imageAlt: 'Christmas snow globe ornament',
    stubTone: 'cream',
    stubLabel: 'WISHES',
  },
];

export default function FeatureCards() {
  return (
    <section aria-label="Quick actions" className={styles.grid}>
      {FEATURES.map(({ key, title, description, to, image, imageAlt, stubTone, stubLabel }) => (
        <Link key={key} to={to} className={styles.cardLink}>
          <TicketCard
            interactive
            illustration={image}
            illustrationAlt={imageAlt}
            stubTone={stubTone}
            stubLabel={stubLabel}
            stubSize="sm"
            stubBarcode={false}
            className={styles.ticketFill}
          >
            <div className={styles.titleRow}>
              <h3 className={styles.title}>{title}</h3>
              <ArrowRight size={15} className={styles.arrow} aria-hidden="true" />
            </div>
            <p className={styles.description}>{description}</p>
          </TicketCard>
        </Link>
      ))}
    </section>
  );
}
