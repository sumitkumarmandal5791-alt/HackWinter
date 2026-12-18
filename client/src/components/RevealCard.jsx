import { useState } from 'react';
import { Calendar, ExternalLink, EyeOff, Gift, MapPin, Sparkles, Wallet } from 'lucide-react';
import { Alert, Badge, Button, Card } from './common';
import { formatCurrency, formatShortDate } from '../utils/formatters';
import styles from './RevealCard.module.css';

/**
 * Festive gift-opening reveal interaction.
 * Recipient details are NOT mounted in the DOM until the user clicks Tap to Reveal.
 */
export default function RevealCard({ matchData, loading, error, onRetry }) {
  const [revealed, setRevealed] = useState(false);

  if (loading) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-secondary)' }}>
          Loading your Secret Santa assignment...
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert tone="error">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <span>{error}</span>
          {onRetry && (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      </Alert>
    );
  }

  if (!matchData) return null;

  const { event, recipient } = matchData;
  const wishlist = recipient.wishlist || [];
  const exchangeDate = formatShortDate(event.exchangeDate);

  return (
    <section aria-labelledby="reveal-heading" className={styles.revealCard}>
      <div className={styles.banner}>
        <div>
          <h2 id="reveal-heading" className={styles.bannerTitle}>
            <Sparkles size={18} aria-hidden="true" />
            Your Secret Santa Match
          </h2>
          <p className={styles.bannerMeta}>
            Budget: {formatCurrency(event.budget, event.currency)}
            {exchangeDate ? ` · Exchange: ${exchangeDate}` : ''}
          </p>
        </div>

        <Button
          variant={revealed ? 'secondary' : 'festive'}
          aria-expanded={revealed}
          onClick={() => setRevealed((prev) => !prev)}
        >
          {revealed ? (
            <>
              <EyeOff size={16} aria-hidden="true" />
              Hide Match
            </>
          ) : (
            <>
              <Gift size={16} aria-hidden="true" />
              Tap to Reveal
            </>
          )}
        </Button>
      </div>

      {!revealed ? (
        <div className={styles.sealedArea}>
          <div className={styles.giftIconBox}>
            <Gift size={30} aria-hidden="true" />
          </div>
          <h3 className={styles.sealedTitle}>Your match is sealed for privacy</h3>
          <p className={styles.sealedText}>
            Make sure nobody is looking over your shoulder, then select{' '}
            <strong>Tap to Reveal</strong> to unwrap your assigned recipient and view their
            wishlist.
          </p>
        </div>
      ) : (
        <div className={styles.revealedArea}>
          <div className={styles.recipientCard}>
            <div>
              <div className={styles.eyebrow}>You are gifting</div>
              <div className={styles.recipientName}>{recipient.displayName}</div>
            </div>

            <div className={styles.metaPills}>
              {recipient.city && (
                <Badge tone="forest">
                  <MapPin size={12} aria-hidden="true" />
                  {recipient.city}
                </Badge>
              )}
              <Badge tone="gold">
                <Wallet size={12} aria-hidden="true" />
                {formatCurrency(event.budget, event.currency)}
              </Badge>
              {exchangeDate && (
                <Badge tone="neutral">
                  <Calendar size={12} aria-hidden="true" />
                  {exchangeDate}
                </Badge>
              )}
            </div>
          </div>

          <div>
            <h3 className={styles.wishlistHeading}>
              {recipient.displayName}&apos;s Private Wishlist
            </h3>
            {wishlist.length === 0 ? (
              <Alert tone="info">
                No wishlist items added yet. Check back soon or pick a thoughtful gift within{' '}
                {formatCurrency(event.budget, event.currency)}.
              </Alert>
            ) : (
              <ul className={styles.wishlist}>
                {wishlist.map((item, idx) => (
                  <li key={`${item.title}-${idx}`} className={styles.wishRow}>
                    <div>
                      <div className={styles.wishTitle}>{item.title}</div>
                      {item.note && <p className={styles.wishNote}>{item.note}</p>}
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.wishLink}
                        >
                          View reference link
                          <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    {item.priceHint !== undefined && (
                      <span className={styles.priceBadge}>
                        ~{formatCurrency(item.priceHint, event.currency)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
