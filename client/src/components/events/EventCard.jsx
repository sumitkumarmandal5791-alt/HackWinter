import { Link } from 'react-router-dom';
import { Calendar, Trash2, Wallet } from 'lucide-react';
import { Badge, TicketCard } from '../common';
import cardCreateImg from '../../assets/illustrations/card-create.webp';
import vanTreeImg from '../../assets/illustrations/van-tree.png';
import ornamentImgOne from '../../assets/illustrations/vintage-ticket-ornaments-1.png';
import ornamentImgTwo from '../../assets/illustrations/vintage-ticket-ornaments-2.png';
import hollyWatermarkImg from '../../assets/illustrations/doodle-holly.png';
import { formatCurrency, formatShortDate, statusBadgeTone } from '../../utils/formatters';
import styles from './EventCard.module.css';

export default function EventCard({ event, onDelete, variant = 'default', ornamentVariant = 1 }) {
  const exchangeLabel = formatShortDate(event.exchangeDate);
  const deadlineLabel = formatShortDate(event.registrationDeadline);

  const metaContent = (
    <>
      <div className={styles.topRow}>
        <h3 className={styles.title}>{event.name}</h3>
        <Badge tone={statusBadgeTone(event.status)}>{event.status}</Badge>
      </div>

      {event.description && <p className={styles.description}>{event.description}</p>}

      <div className={styles.metaRow}>
        <span className={styles.metaItem}>
          <Wallet size={14} aria-hidden="true" />
          <span className={styles.mono}>{formatCurrency(event.budget, event.currency)}</span>
        </span>

        {exchangeLabel && (
          <span className={styles.metaItem}>
            <Calendar size={14} aria-hidden="true" />
            <span>Exchange {exchangeLabel}</span>
          </span>
        )}

        {!exchangeLabel && deadlineLabel && (
          <span className={styles.metaItem}>
            <Calendar size={14} aria-hidden="true" />
            <span>Closes {deadlineLabel}</span>
          </span>
        )}

        {event.isOrganizer && <Badge tone="forest">Organizer</Badge>}
        {event.participantStatus === 'DROPPED' && <Badge tone="red">Withdrawn</Badge>}
      </div>
    </>
  );

  /* Vintage scalloped ornament-and-barcode ticket used exclusively on /events and /events?view=wishlists */
  if (variant === 'vintage') {
    const ornamentSrc = ornamentVariant === 2 ? ornamentImgTwo : ornamentImgOne;

    const vintageTicket = (
      <div className={styles.vintageShadow}>
        <div className={styles.vintageBody}>
          <div className={styles.vintageLeft}>
            <img
              src={hollyWatermarkImg}
              alt=""
              aria-hidden="true"
              className={styles.vintageHollyWatermark}
            />
            <div className={styles.vintageContent}>
              {onDelete ? (
                <>
                  <Link to={`/events/${event.eventId}`} className={styles.link}>
                    {metaContent}
                  </Link>
                  <div className={styles.vintageActionFooter}>
                    <button
                      type="button"
                      onClick={() => onDelete(event)}
                      className={styles.deleteBtn}
                      aria-label={`Delete ${event.name}`}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Delete Event</span>
                    </button>
                  </div>
                </>
              ) : (
                metaContent
              )}
            </div>
          </div>

          <div className={styles.vintageOrnamentBox}>
            <img
              src={ornamentSrc}
              alt="Vintage Christmas ornaments illustration"
              className={styles.vintageOrnamentImg}
              loading="lazy"
            />
          </div>

          <div className={styles.vintageStub} aria-hidden="true">
            <span className={styles.vintagePerforation} />
            <span className={styles.vintageBarcode} />
          </div>
        </div>
      </div>
    );

    if (onDelete) return vintageTicket;

    return (
      <Link to={`/events/${event.eventId}`} className={styles.link}>
        {vintageTicket}
      </Link>
    );
  }

  /* Default ticket used across Dashboard and all other routes */
  const illustration = event.isOrganizer ? cardCreateImg : vanTreeImg;
  const stubTone = event.isOrganizer ? 'pink' : 'sage';
  const stubLabel = event.isOrganizer ? 'HOST' : 'PASS';

  if (!onDelete) {
    return (
      <Link to={`/events/${event.eventId}`} className={styles.link}>
        <TicketCard
          interactive
          illustration={illustration}
          stubTone={stubTone}
          stubLabel={stubLabel}
          stubSize="sm"
        >
          {metaContent}
        </TicketCard>
      </Link>
    );
  }

  return (
    <TicketCard
      interactive
      illustration={illustration}
      stubTone={stubTone}
      stubLabel={stubLabel}
      stubSize="sm"
      contentClassName={styles.shellContent}
    >
      <Link to={`/events/${event.eventId}`} className={styles.link}>
        {metaContent}
      </Link>

      <div className={styles.actionFooter}>
        <button
          type="button"
          onClick={() => onDelete(event)}
          className={styles.deleteBtn}
          aria-label={`Delete ${event.name}`}
        >
          <Trash2 size={14} aria-hidden="true" />
          <span>Delete Event</span>
        </button>
      </div>
    </TicketCard>
  );
}
