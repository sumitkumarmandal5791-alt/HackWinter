import { motion } from 'motion/react';
import showcaseImg from '../../assets/landing/secret-santa-showcase.jpg';
import styles from './SecretSantaShowcase.module.css';

export default function SecretSantaShowcase() {
  return (
    <div className={styles.showcaseCol}>
      <div className={styles.headerBlock}>
        <span className={styles.eyebrow}>Secret Santa, Sorted</span>
        <h2 className={styles.heading}>Your Christmas exchange, beautifully organised.</h2>
        <p className={styles.lead}>
          Add participants, set a spending limit, draw names privately, and reveal one secret match
          at a time.
        </p>
      </div>

      <motion.figure
        className={styles.frame}
        whileHover={{ y: -4 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
      >
        <img
          src={showcaseImg}
          alt="Secret Santa, Sorted editorial product showcase displaying event settings, participant list, and private reveal cards"
          className={styles.image}
          loading="lazy"
        />
      </motion.figure>
    </div>
  );
}
