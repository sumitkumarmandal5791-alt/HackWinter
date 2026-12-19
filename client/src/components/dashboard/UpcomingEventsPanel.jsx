import { Link } from 'react-router-dom';
import { CalendarClock, ChevronRight, Gift, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { Badge, Card } from '../common';
import { formatShortDate, statusBadgeTone } from '../../utils/formatters';
import {
  getTodayDateKey,
  parseDateKeyToLocalDate,
  parseEventLocalDateKey,
} from '../../utils/calendarUtils';
import styles from './UpcomingEventsPanel.module.css';

export function getDayCountdownText(exchangeDate, now = new Date()) {
  const targetKey = parseEventLocalDateKey(exchangeDate);
  if (!targetKey) return null;
  const targetDate = parseDateKeyToLocalDate(targetKey);
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round(
    (targetDate.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays < 0) return null;
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'In 1 day';
  return `In ${diffDays} days`;
}

export function getUpcomingEvents(events, limit = 3, now = new Date()) {
  if (!Array.isArray(events)) return [];
  const todayKey = getTodayDateKey(now);

  return events
    .filter((ev) => {
      if (!ev) return false;
      if (ev.status === 'COMPLETED' || ev.status === 'CANCELLED') return false;
      if (
        !ev.isOrganizer &&
        (ev.participantStatus === 'DROPPED' || ev.participantStatus === 'WITHDRAWN')
      ) {
        return false;
      }
      if (!ev.exchangeDate) return true;
      const dateKey = parseEventLocalDateKey(ev.exchangeDate);
      return dateKey ? dateKey >= todayKey : false;
    })
    .sort((a, b) => {
      const keyA = parseEventLocalDateKey(a.exchangeDate);
      const keyB = parseEventLocalDateKey(b.exchangeDate);
      if (keyA && keyB) {
        if (keyA !== keyB) return keyA < keyB ? -1 : 1;
        return (a.name || '').localeCompare(b.name || '');
      }
      if (keyA) return -1;
      if (keyB) return 1;
      return (a.name || '').localeCompare(b.name || '');
    })
    .slice(0, limit);
}

export default function UpcomingEventsPanel({ events = [], loading = false, referenceDate }) {
  const now = referenceDate || new Date();
  const upcoming = getUpcomingEvents(events, 3, now);

  return (
    <Card className={styles.panel} aria-labelledby="upcoming-events-heading">
      <div className={styles.header}>
        <span className={styles.titleGroup}>
          <CalendarClock size={17} className={styles.headerIcon} aria-hidden="true" />
          <h2 id="upcoming-events-heading" className={styles.title}>
            Upcoming Events
          </h2>
        </span>
        {events.length > 0 && (
          <Link to="/events" className={styles.viewAllLink}>
            View all
          </Link>
        )}
      </div>

      {loading ? (
        <div className={styles.loadingState} role="status">
          Loading upcoming exchanges…
        </div>
      ) : upcoming.length === 0 ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <Sparkles size={18} />
          </span>
          <p className={styles.emptyTitle}>No upcoming exchanges yet</p>
          <p className={styles.emptyCopy}>
            Create an exchange or join with an invite code to track upcoming dates here.
          </p>
          <div className={styles.emptyActions}>
            <Link to="/events/new" className={styles.emptyLink}>
              Create Event
            </Link>
            <Link to="/join" className={styles.emptyLinkSecondary}>
              Join Event
            </Link>
          </div>
        </div>
      ) : (
        <ul className={styles.list}>
          {upcoming.map((ev, index) => {
            const countdown = ev.exchangeDate ? getDayCountdownText(ev.exchangeDate, now) : null;
            const dateText = ev.exchangeDate ? formatShortDate(ev.exchangeDate) : 'Date TBD';
            const roleLabel = ev.isOrganizer ? 'Organizer' : 'Participant';

            return (
              <motion.li
                key={ev.eventId}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(index * 0.04, 0.2) }}
              >
                <Link to={`/events/${ev.eventId}`} className={styles.item}>
                  <span
                    className={`${styles.festiveBadge} ${
                      ev.isOrganizer ? styles.badgeRed : styles.badgeSage
                    }`}
                    aria-hidden="true"
                  >
                    <Gift size={13} />
                  </span>

                  <div className={styles.itemBody}>
                    <div className={styles.itemTop}>
                      <span className={styles.itemName}>{ev.name}</span>
                      <span className={styles.itemRight}>
                        <Badge tone={statusBadgeTone(ev.status)}>{ev.status}</Badge>
                        <ChevronRight size={13} className={styles.chevron} aria-hidden="true" />
                      </span>
                    </div>

                    <div className={styles.itemMeta}>
                      <span>{dateText}</span>
                      {countdown && <span className={styles.countdown}>{countdown}</span>}
                      <span className={styles.rolePill}>{roleLabel}</span>
                    </div>
                  </div>
                </Link>
              </motion.li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
