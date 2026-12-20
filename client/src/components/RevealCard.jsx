import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  EyeOff,
  Gift,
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

const REVEAL_FLAKES = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  left: `${(i * 5 + (i % 3) * 2) % 96 + 2}%`,
  size: `${5 + (i % 4) * 2}px`,
  delay: `${(i % 6) * 0.14}s`,
  duration: `${1.9 + (i % 5) * 0.35}s`,
  drift: `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 6)}px`,
  tone: i % 3 === 0 ? 'gold' : i % 3 === 1 ? 'white' : 'rose',
}));

/**
 * Interactive gift-opening reveal experience.
 * Recipient details are NOT mounted in the DOM until the user clicks Tap to Reveal.
 */
export default function RevealCard({ matchData, loading, error, onRetry, onReveal }) {
  const { showToast } = useToast();
  const [revealed, setRevealed] = useState(false);
  const [checkedItems, setCheckedItems] = useState({});
  const [snowBurstKey, setSnowBurstKey] = useState(0);
  const [showSnowBurst, setShowSnowBurst] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);

  useEffect(() => {
    if (!showSnowBurst) return undefined;
    const timer = setTimeout(() => setShowSnowBurst(false), 3200);
    return () => clearTimeout(timer);
  }, [showSnowBurst, snowBurstKey]);

  function handleOpenReveal() {
    setRevealed(true);
    setSnowBurstKey((k) => k + 1);
    setShowSnowBurst(true);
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
  const fullDeliveryAddress = [recipient.address, recipient.city]
    .filter(Boolean)
    .join(recipient.address && recipient.city && !recipient.address.toLowerCase().includes(recipient.city.toLowerCase()) ? ', ' : '');

  async function handleCopyAddress() {
    if (!fullDeliveryAddress) return;
    try {
      await navigator.clipboard?.writeText(fullDeliveryAddress);
      setCopiedAddress(true);
      showToast('Delivery address copied to clipboard.');
      setTimeout(() => setCopiedAddress(false), 2000);
    } catch {
      // ignore clipboard failures
    }
  }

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
        {showSnowBurst && (
          <div key={snowBurstKey} className={styles.snowBurstLayer} aria-hidden="true">
            {REVEAL_FLAKES.map((flake) => (
              <span
                key={flake.id}
                className={`${styles.snowFlake} ${
                  flake.tone === 'gold'
                    ? styles.flakeGold
                    : flake.tone === 'rose'
                      ? styles.flakeRose
                      : styles.flakeWhite
                }`}
                style={{
                  left: flake.left,
                  width: flake.size,
                  height: flake.size,
                  animationDelay: flake.delay,
                  animationDuration: flake.duration,
                  '--drift': flake.drift,
                }}
              />
            ))}
          </div>
        )}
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

          <div className={styles.addressBox}>
            <div className={styles.addressHeader}>
              <span className={styles.addressTitleRow}>
                <Truck size={15} className={styles.addressIcon} aria-hidden="true" />
                <span>Gift Delivery Address</span>
              </span>
              {fullDeliveryAddress && (
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className={styles.copyAddrBtn}
                >
                  {copiedAddress ? (
                    <Check size={13} aria-hidden="true" />
                  ) : (
                    <Copy size={13} aria-hidden="true" />
                  )}
                  <span>{copiedAddress ? 'Copied' : 'Copy Address'}</span>
                </button>
              )}
            </div>

            {fullDeliveryAddress ? (
              <div className={styles.addressBody}>
                {recipient.address && <p className={styles.addressLine}>{recipient.address}</p>}
                {recipient.city && (
                  <p className={styles.addressCity}>
                    <MapPin size={13} aria-hidden="true" />
                    <span>{recipient.city}</span>
                  </p>
                )}
              </div>
            ) : (
              <p className={styles.addressMissing}>
                No delivery address saved yet by {recipient.displayName}. Ask them or check back once they add it in Profile Settings.
              </p>
            )}
          </div>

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
                {formatCurrency(event.budget, event.currency)}.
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
        </motion.div>
      )}
      </div>
    </TicketCard>
  );
}
