import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import wishlistArtwork from '../../assets/landing/the-wishlist.jpg';
import styles from './ChristmasWishlistCTA.module.css';

export default function ChristmasWishlistCTA({ user }) {
  const targetRoute = user ? '/events?view=wishlists' : '/auth?mode=register';
  const linkState = user ? undefined : { from: '/events?view=wishlists' };

  return (
    <div className={styles.wishlistCol}>
      <motion.div
        className={styles.cardWrap}
        whileHover={{ y: -4, scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        <Link
          to={targetRoute}
          state={linkState}
          className={styles.artworkCardLink}
          aria-label="Come make the wishlist"
        >
          <img
            src={wishlistArtwork}
            alt="Deep burgundy editorial artwork featuring the wishlist ivory card with red heart wax seal, gold stars, and Christmas tree"
            className={styles.artworkImg}
            loading="lazy"
          />

          <span className={styles.cardCenterPatch}>
            <span className={styles.scriptPrefix}>Come make</span>
            <span className={styles.serifHeading}>THE WISHLIST</span>
            <span className={styles.cardActionHint}>
              <span>Open wishlist</span>
              <ArrowRight size={13} aria-hidden="true" />
            </span>
          </span>
        </Link>
      </motion.div>
    </div>
  );
}
