import { useMemo, useState } from 'react';
import { ExternalLink, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { GIFT_CATEGORIES, filterGifts } from '../../services/gifts';
import { cardInteractiveMotion } from '../../animations/motion/variants';
import styles from './GiftIdeasSection.module.css';

export default function GiftIdeasSection() {
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const items = useMemo(
    () => filterGifts({ category: activeCategory, query: searchQuery }),
    [activeCategory, searchQuery]
  );

  const hasFilters = activeCategory !== 'ALL' || searchQuery.trim().length > 0;

  const handleReset = () => {
    setActiveCategory('ALL');
    setSearchQuery('');
  };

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

        <div className={styles.controls}>
          <div className={styles.searchWrap}>
            <label htmlFor="gift-ideas-search" className={styles.srOnly}>
              Search gift products by name or category
            </label>
            <Search size={15} className={styles.searchIcon} aria-hidden="true" />
            <input
              id="gift-ideas-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search gifts or categories..."
              className={styles.searchInput}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className={styles.clearBtn}
                aria-label="Clear gift search"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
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
      </div>

      {items.length === 0 ? (
        <div className={styles.emptyState}>
          <p className={styles.emptyText}>No gift products match your search or selected category.</p>
          {hasFilters && (
            <button type="button" onClick={handleReset} className={styles.resetBtn}>
              Show all gift ideas
            </button>
          )}
        </div>
      ) : (
        <motion.div
          key={`${activeCategory}-${searchQuery.trim().toLowerCase()}`}
          className={styles.grid}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          {items.map((item) => {
            const hasVerifiedPrice = Boolean(item.price);

            return (
              <motion.article
                key={item.id}
                className={styles.cardFrame}
                {...cardInteractiveMotion}
              >
                <a
                  href={item.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${item.name} (${item.category})`}
                  className={styles.card}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className={styles.productImg}
                    loading="lazy"
                  />

                  <span className={styles.categoryBadge}>{item.category}</span>

                  <div className={styles.overlay}>
                    <div className={styles.titleRow}>
                      <h3 className={styles.title}>{item.name}</h3>
                      <ExternalLink size={14} className={styles.linkCue} aria-hidden="true" />
                    </div>
                    <p className={styles.description}>{item.description}</p>
                    {hasVerifiedPrice && (
                      <div className={styles.cardFooter}>
                        <span className={styles.price}>{item.price}</span>
                      </div>
                    )}
                  </div>
                </a>
              </motion.article>
            );
          })}
        </motion.div>
      )}
    </section>
  );
}
