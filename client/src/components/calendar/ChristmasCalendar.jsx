import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CalendarDays, ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Badge, Card } from '../common';
import { formatShortDate, statusBadgeTone } from '../../utils/formatters';
import {
  buildMonthGrid,
  formatDateKeyHeading,
  getTodayDateKey,
  groupEventsByDate,
  shiftMonth,
} from '../../utils/calendarUtils';
import SantaHatIcon from './SantaHatIcon';
import styles from './ChristmasCalendar.module.css';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ChristmasCalendar({ events = [], loading = false, initialDate }) {
  const anchorDate = useMemo(() => initialDate || new Date(), [initialDate]);
  const todayKey = useMemo(() => getTodayDateKey(anchorDate), [anchorDate]);

  const [viewMonth, setViewMonth] = useState(() => ({
    year: anchorDate.getFullYear(),
    monthIndex: anchorDate.getMonth(),
  }));
  const [selectedDateKey, setSelectedDateKey] = useState(null);

  const eventsByDate = useMemo(() => groupEventsByDate(events), [events]);

  const monthCells = useMemo(
    () => buildMonthGrid(viewMonth.year, viewMonth.monthIndex),
    [viewMonth.year, viewMonth.monthIndex]
  );

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        month: 'long',
        year: 'numeric',
      }).format(new Date(viewMonth.year, viewMonth.monthIndex, 1)),
    [viewMonth.year, viewMonth.monthIndex]
  );

  const isViewingCurrentMonth =
    viewMonth.year === anchorDate.getFullYear() &&
    viewMonth.monthIndex === anchorDate.getMonth();

  const selectedEvents = selectedDateKey ? eventsByDate.get(selectedDateKey) || [] : [];

  function handlePrevMonth() {
    setViewMonth((prev) => shiftMonth(prev.year, prev.monthIndex, -1));
  }

  function handleNextMonth() {
    setViewMonth((prev) => shiftMonth(prev.year, prev.monthIndex, 1));
  }

  function handleResetToday() {
    setViewMonth({
      year: anchorDate.getFullYear(),
      monthIndex: anchorDate.getMonth(),
    });
    setSelectedDateKey(todayKey);
  }

  function handleSelectDay(cell) {
    setSelectedDateKey((prev) => (prev === cell.dateKey ? null : cell.dateKey));
  }

  return (
    <Card className={styles.calendarCard} aria-label="Secret Santa exchange calendar">
      <div className={styles.header}>
        <div className={styles.monthTitleWrap}>
          <CalendarDays size={16} className={styles.headerIcon} aria-hidden="true" />
          <h2 className={styles.monthTitle}>{monthLabel}</h2>
        </div>

        <div className={styles.navGroup}>
          {!isViewingCurrentMonth && (
            <button
              type="button"
              className={styles.todayBtn}
              onClick={handleResetToday}
            >
              Today
            </button>
          )}
          <button
            type="button"
            className={styles.navBtn}
            aria-label="Previous month"
            onClick={handlePrevMonth}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.navBtn}
            aria-label="Next month"
            onClick={handleNextMonth}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className={styles.weekdays} aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day} className={styles.weekday}>
            {day}
          </span>
        ))}
      </div>

      <div className={styles.grid} role="grid" aria-label={monthLabel}>
        {monthCells.map((cell) => {
          const dayEvents = eventsByDate.get(cell.dateKey) || [];
          const hasEvents = dayEvents.length > 0;
          const isToday = cell.dateKey === todayKey;
          const isSelected = cell.dateKey === selectedDateKey;
          const formattedDate = formatDateKeyHeading(cell.dateKey);
          const ariaLabel = hasEvents
            ? `${formattedDate}, ${dayEvents.length} ${dayEvents.length === 1 ? 'exchange' : 'exchanges'}`
            : formattedDate;

          return (
            <button
              key={cell.dateKey}
              type="button"
              role="gridcell"
              aria-label={ariaLabel}
              aria-pressed={isSelected}
              onClick={() => handleSelectDay(cell)}
              className={[
                styles.dayCell,
                !cell.inCurrentMonth ? styles.dayOutside : '',
                hasEvents ? styles.dayHasEvent : '',
                isToday ? styles.dayToday : '',
                isSelected ? styles.daySelected : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {hasEvents && (
                <span className={styles.hatSlot} title={`${dayEvents.length} scheduled`}>
                  <SantaHatIcon size={15} />
                  {dayEvents.length > 1 && (
                    <span className={styles.multiBadge}>{dayEvents.length}</span>
                  )}
                </span>
              )}
              <span className={styles.dayNum}>{cell.dayNumber}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <p className={styles.hint}>Syncing exchange dates…</p>
      ) : (
        <AnimatePresence initial={false}>
          {selectedDateKey ? (
            <motion.div
              key="day-details"
              className={styles.dayDetails}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              <div className={styles.detailsHeader}>
                <span className={styles.detailsDate}>{formatDateKeyHeading(selectedDateKey)}</span>
                <button
                  type="button"
                  className={styles.clearSelection}
                  onClick={() => setSelectedDateKey(null)}
                >
                  Close
                </button>
              </div>

              {selectedEvents.length === 0 ? (
                <p className={styles.emptyDay}>
                  No exchanges scheduled for {formatDateKeyHeading(selectedDateKey)}.
                </p>
              ) : (
                <ul className={styles.eventList}>
                  {selectedEvents.map((ev) => (
                    <li key={ev.eventId}>
                      <Link to={`/events/${ev.eventId}`} className={styles.eventItem}>
                        <div className={styles.eventTop}>
                          <span className={styles.eventName}>{ev.name}</span>
                          <ArrowUpRight size={14} className={styles.eventArrow} aria-hidden="true" />
                        </div>
                        <div className={styles.eventMeta}>
                          <span>{formatShortDate(ev.exchangeDate)}</span>
                          <Badge tone={statusBadgeTone(ev.status)}>{ev.status}</Badge>
                          <span className={styles.roleTag}>
                            {ev.isOrganizer ? 'Organizer' : 'Participant'}
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          ) : (
            <p className={styles.hint}>
              {eventsByDate.size > 0
                ? 'Select a date marked with a Santa hat to view your scheduled exchanges.'
                : 'Your exchange dates will appear here with a Santa hat once scheduled.'}
            </p>
          )}
        </AnimatePresence>
      )}
    </Card>
  );
}
