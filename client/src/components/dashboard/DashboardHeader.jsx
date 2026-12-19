import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Settings, Gift, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import styles from './DashboardHeader.module.css';

function buildNotifications(events) {
  if (!Array.isArray(events) || events.length === 0) return [];
  const items = [];
  for (const ev of events) {
    if (ev.status === 'DRAWN' && ev.participantStatus === 'ACTIVE') {
      items.push({
        id: `drawn-${ev.eventId}`,
        title: `${ev.name} is drawn`,
        detail: 'Your Secret Santa recipient is ready to reveal.',
        to: `/events/${ev.eventId}`,
      });
    } else if (ev.status === 'REMATCH_REQUIRED' && ev.isOrganizer) {
      items.push({
        id: `rematch-${ev.eventId}`,
        title: `Rematch needed: ${ev.name}`,
        detail: 'A participant withdrew. Open organizer controls to rematch.',
        to: `/events/${ev.eventId}`,
      });
    }
  }
  return items.slice(0, 4);
}

export default function DashboardHeader({ user, events = [] }) {
  const [open, setOpen] = useState(false);
  const popoverRef = useRef(null);
  const notifications = buildNotifications(events);
  const todayLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const greetingName = user?.name?.trim() || 'there';

  useEffect(() => {
    if (!open) return undefined;
    function handleOutside(e) {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <header className={styles.header}>
      <div className={styles.titleBlock}>
        <p className={styles.dateStamp}>{todayLabel}</p>
        <h1 className={styles.greeting}>Hello, {greetingName}!</h1>
      </div>

      <div className={styles.controls} ref={popoverRef}>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label="Notifications"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          <Bell size={18} aria-hidden="true" />
          {notifications.length > 0 && (
            <span className={styles.badge} aria-label={`${notifications.length} notifications`}>
              {notifications.length}
            </span>
          )}
        </button>

        <Link to="/profile" className={styles.iconBtn} aria-label="Settings">
          <Settings size={18} aria-hidden="true" />
        </Link>

        <AnimatePresence>
          {open && (
            <motion.div
              className={styles.popover}
              role="region"
              aria-label="Notifications"
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              <div className={styles.popoverHeader}>
                <span>Notifications</span>
                {notifications.length > 0 && (
                  <span className={styles.popoverCount}>{notifications.length}</span>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className={styles.popoverEmpty}>
                  <Sparkles size={16} aria-hidden="true" />
                  <span>No new exchange alerts right now.</span>
                </div>
              ) : (
                <ul className={styles.popoverList}>
                  {notifications.map((item) => (
                    <li key={item.id}>
                      <Link
                        to={item.to}
                        className={styles.popoverItem}
                        onClick={() => setOpen(false)}
                      >
                        <span className={styles.popoverIcon}>
                          <Gift size={14} aria-hidden="true" />
                        </span>
                        <span className={styles.popoverCopy}>
                          <strong>{item.title}</strong>
                          <span>{item.detail}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
