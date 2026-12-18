import { Link } from 'react-router-dom';
import { Calendar, Wallet } from 'lucide-react';
import { Badge, Card } from '../common';
import { formatCurrency, formatShortDate, statusBadgeTone } from '../../utils/formatters';
import styles from './EventCard.module.css';

export default function EventCard({ event }) {
  const exchangeLabel = formatShortDate(event.exchangeDate);
  const deadlineLabel = formatShortDate(event.registrationDeadline);

  return (
    <Link to={`/events/${event.eventId}`} className={styles.link}>
      <Card interactive>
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
      </Card>
    </Link>
  );
}
