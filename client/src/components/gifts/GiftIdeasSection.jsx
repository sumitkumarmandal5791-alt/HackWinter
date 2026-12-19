import { useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Coffee,
  ExternalLink,
  Flame,
  FlaskConical,
  Gamepad2,
  Gift,
  Headphones,
  Lamp,
  Palette,
  Puzzle,
  Sparkles,
  Watch,
} from 'lucide-react';
import { motion } from 'motion/react';
import { GIFT_CATEGORIES, getGiftsByCategory } from '../../services/gifts';
import { cardInteractiveMotion } from '../../animations/motion/variants';
import styles from './GiftIdeasSection.module.css';

const ICON_MAP = {
  BookOpen,
  Briefcase,
  Coffee,
  Flame,
  FlaskConical,
  Gamepad2,
  Gift,
  Headphones,
  Lamp,
  Palette,
  Puzzle,
  Sparkles,
  Watch,
};

export default function GiftIdeasSection() {
  const [activeCategory, setActiveCategory] = useState('ALL');
  const items = getGiftsByCategory(activeCategory);

  return (
    <section className={styles.section} aria-labelledby="gift-ideas-heading">
      <div className={styles.headerRow}>
        <div>
          <h2 id="gift-ideas-heading" className={styles.heading}>
            Gift Ideas
          </h2>
          <p className={styles.subheading}>
            Curated holiday inspiration — separate from personal event wishlists.
          </p>
        </div>

        <div className={styles.tabs} role="tablist" aria-label="Gift categories">
          {GIFT_CATEGORIES.map((cat) => {
            const selected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveCategory(cat.id)}
                className={`${styles.tab} ${selected ? styles.tabActive : ''}`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      <motion.div
        key={activeCategory}
        className={styles.grid}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        {items.map((item) => {
          const IconComponent = ICON_MAP[item.iconName] || Gift;
          const accentClass =
            item.accent === 'pink'
              ? styles.mediaPink
              : item.accent === 'sage'
                ? styles.mediaSage
                : styles.mediaCream;

          return (
            <motion.article
              key={item.id}
              className={styles.card}
              {...cardInteractiveMotion}
            >
              <div className={`${styles.mediaBox} ${accentClass}`}>
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className={styles.productImg}
                    loading="lazy"
                  />
                ) : (
                  <div className={styles.iconStage} aria-hidden="true">
                    <span className={styles.iconRing}>
                      <IconComponent size={28} />
                    </span>
                  </div>
                )}
                <span className={styles.categoryPill}>{item.categoryLabel}</span>
              </div>

              <div className={styles.cardBody}>
                <div className={styles.titleRow}>
                  <h3 className={styles.title}>{item.title}</h3>
                </div>
                <p className={styles.description}>{item.description}</p>
              </div>

              <div className={styles.cardFooter}>
                <span className={styles.price}>{item.priceLabel}</span>
                <a
                  href={item.amazonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.amazonBtn}
                >
                  <span>View on Amazon</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              </div>
            </motion.article>
          );
        })}
      </motion.div>
    </section>
  );
}
