import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  EyeOff,
  Gift,
  Lightbulb,
  MapPin,
  Sparkles,
  Truck,
  Wallet,
} from 'lucide-react';
import { Alert, Avatar, Badge, Button, Card, SkeletonLine, TicketCard } from './common';
import { useToast } from '../context/ToastContext';
import cardCreateImg from '../assets/illustrations/card-create.webp';
import { formatCurrency, formatShortDate } from '../utils/formatters';
import styles from './RevealCard.module.css';

const GENERAL_GIFT_IDEAS = [
  { category: 'Books & Stationery', idea: 'Hardcover novel or dotted notebook + pen', maxBudget: 500 },
  { category: 'Coffee & Desk', idea: 'Artisan coffee beans or insulated desk mug', maxBudget: 600 },
  { category: 'Cozy Essentials', idea: 'Scented soy candle or knit winter socks', maxBudget: 450 },
  { category: 'Tech & Gadgets', idea: 'Braided cable organizer or wireless charger', maxBudget: 800 },
  { category: 'Digital E-Gifts', idea: 'Bookstore or streaming gift voucher (instant cross-city)', maxBudget: 300 },
];

/**
 * Interactive gift-opening reveal experience.
 * Recipient details are NOT mounted in the DOM until the user clicks Tap to Reveal.
 */
export default function RevealCard({ matchData, loading, error, onRetry, onReveal }) {
  const { showToast } = useToast();
  const [revealed, setRevealed] = useState(false);
  const [checkedItems, setCheckedItems] = useState({});
  const [showIdeas, setShowIdeas] = useState(false);

  function handleOpenReveal() {
    setRevealed(true);
    onReveal?.(matchData?.recipient);
    if (matchData?.recipient?.displayName) {
      showToast(`Secret Santa match revealed: ${matchData.recipient.displayName}!`);
    }
  }

  const storageKey = matchData?.event?.eventId && matchData?.recipient?.userId
    ? `santa_gift_checklist_${matchData.event.eventId}_${matchData.recipient.userId}`
    : null;

  useEffect(() => {
    if (!storageKey) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setCheckedItems(JSON.parse(saved));
    } catch {
      // ignore storage failures
    }
  }, [storageKey]);

  function toggleChecklist(idx) {
    setCheckedItems((prev) => {
      const next = { ...prev, [idx]: !prev[idx] };
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  }

  if (loading) {
    return (
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '0.5rem 0' }}>
          <SkeletonLine width="42%" height="22px" />
          <SkeletonLine width="85%" height="14px" />
          <SkeletonLine width="60%" height="14px" />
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
  const matchingIdeas = GENERAL_GIFT_IDEAS.filter(
    (g) => !event.budget || g.maxBudget <= Number(event.budget) * 1.25
  );

  return (
    <TicketCard
      as="section"
      aria-labelledby="reveal-heading"
      illustration={cardCreateImg}
      stubTone="pink"
      stubLabel="REVEAL"
      stubSize="lg"
      className={styles.revealTicket}
    >
      <div className={styles.revealCard}>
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
          onClick={() => (revealed ? setRevealed(false) : handleOpenReveal())}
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
          <motion.button
            type="button"
            className={styles.giftEnvelope}
            aria-label="Open gift envelope to reveal your match"
            onClick={handleOpenReveal}
            whileHover={{ scale: 1.04, y: -3 }}
            whileTap={{ scale: 0.97 }}
          >
            <span className={styles.ribbonH} aria-hidden="true" />
            <span className={styles.ribbonV} aria-hidden="true" />
            <span className={styles.waxBadge}>
              <Gift size={22} aria-hidden="true" />
            </span>
          </motion.button>
          <h3 className={styles.sealedTitle}>Your match is sealed for privacy</h3>
          <p className={styles.sealedText}>
            Make sure nobody is looking over your shoulder, then select{' '}
            <strong>Tap to Reveal</strong> to unwrap your assigned recipient and view their
            wishlist.
          </p>
        </div>
      ) : (
        <motion.div
          className={styles.revealedArea}
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className={styles.recipientCard}>
            <div className={styles.recipientLeft}>
              <Avatar name={recipient.displayName} tone="forest" />
              <div>
                <div className={styles.eyebrow}>You are gifting</div>
                <div className={styles.recipientName}>{recipient.displayName}</div>
              </div>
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

          {recipient.city && (
            <div className={styles.shippingBanner}>
              <Truck size={16} aria-hidden="true" />
              <span>
                Cross-city exchange: plan delivery to <strong>{recipient.city}</strong>
                {exchangeDate ? ` before ${exchangeDate}` : ''}.
              </span>
            </div>
          )}

          <div>
            <h3 className={styles.wishlistHeading}>
              <span>{recipient.displayName}&apos;s Private Wishlist</span>
              {wishlist.length > 0 && (
                <span className={styles.wishlistHint}>Check items off privately as you shop</span>
              )}
            </h3>
            {wishlist.length === 0 ? (
              <Alert tone="info">
                No wishlist items added yet. Pick a thoughtful gift within{' '}
                {formatCurrency(event.budget, event.currency)} or browse general budget ideas below.
              </Alert>
            ) : (
              <ul className={styles.wishlist}>
                {wishlist.map((item, idx) => {
                  const done = Boolean(checkedItems[idx]);
                  return (
                    <li key={`${item.title}-${idx}`} className={styles.wishRow}>
                      <div className={styles.wishLeft}>
                        <button
                          type="button"
                          aria-label={`Mark ${item.title} as ${done ? 'not purchased' : 'purchased'}`}
                          aria-pressed={done}
                          onClick={() => toggleChecklist(idx)}
                          className={`${styles.checkBtn} ${done ? styles.checkBtnDone : ''}`}
                        >
                          {done && <Check size={13} aria-hidden="true" />}
                        </button>
                        <div>
                          <div className={`${styles.wishTitle} ${done ? styles.wishTitleDone : ''}`}>
                            {item.title}
                          </div>
                          {item.note && <p className={styles.wishNote}>{item.note}</p>}
                          {item.url && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.wishLink}
                            >
                              {item.source === 'AMAZON_CREATORS' ||
                              item.source === 'AMAZON_URL' ||
                              /amazon\./i.test(item.url)
                                ? 'Buy on Amazon'
                                : 'View reference link'}
                              <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                      {(item.priceDisplay || item.price !== undefined || item.priceHint !== undefined) && (
                        <span className={styles.priceBadge}>
                          {item.priceDisplay ||
                            (item.price !== undefined
                              ? formatCurrency(item.price, item.currency || event.currency)
                              : `~${formatCurrency(item.priceHint, event.currency)}`)}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className={styles.ideasBox}>
            <div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowIdeas((prev) => !prev)}
              >
                <Lightbulb size={15} aria-hidden="true" />
                {showIdeas ? 'Hide Budget Gift Ideas' : `Need Inspiration within ${formatCurrency(event.budget, event.currency)}?`}
                {showIdeas ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </Button>
            </div>

            {showIdeas && (
              <div className={styles.ideasGrid}>
                {(matchingIdeas.length > 0 ? matchingIdeas : GENERAL_GIFT_IDEAS).map((g) => (
                  <div key={g.category} className={styles.ideaCard}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{g.category}</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                        {g.idea}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
      </div>
    </TicketCard>
  );
}
