import { Link } from 'react-router-dom';
import { Calendar, Trash2, Wallet } from 'lucide-react';
import { Badge, Card } from '../common';
import { formatCurrency, formatShortDate, statusBadgeTone } from '../../utils/formatters';
import styles from './EventCard.module.css';

export default function EventCard({ event, onDelete }) {
  const exchangeLabel = formatShortDate(event.exchangeDate);
  const deadlineLabel = formatShortDate(event.registrationDeadline);

  const cardContent = (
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

  if (!onDelete) {
    return (
      <Link to={`/events/${event.eventId}`} className={styles.link}>
        <Card interactive>{cardContent}</Card>
      </Link>
    );
  }

  return (
    <Card interactive className={styles.cardShell}>
      <Link to={`/events/${event.eventId}`} className={styles.link}>
        {cardContent}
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
    </Card>
  );
}
