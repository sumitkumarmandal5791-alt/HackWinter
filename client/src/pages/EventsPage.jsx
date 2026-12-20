import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, Heart, PlusCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { api } from '../api/apiClient';
import { useToast } from '../context/ToastContext';
import emptyTreeImg from '../assets/illustrations/empty-tree.webp';
import ornamentImgTwo from '../assets/illustrations/vintage-ticket-ornaments-2.png';
import { Alert, Button, EmptyState, Modal, SkeletonCard, TicketCard } from '../components/common';
import EventCard from '../components/events/EventCard';
import { pageVariants } from '../animations/motion/variants';
import styles from './EventsPage.module.css';

export default function EventsPage() {
  const [searchParams] = useSearchParams();
  const isWishlistView = searchParams.get('view') === 'wishlists';
  const { showToast } = useToast();

  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState('active'); // 'active' | 'completed' | 'all'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const prevStatusMapRef = useRef(null);
  const inFlightRef = useRef(false);

  const loadEvents = useCallback(
    async ({ silent = false, notifyChanges = false } = {}) => {
      if (inFlightRef.current && silent) return;
      inFlightRef.current = true;

      if (!silent) {
        setLoading(true);
        setError('');
      }

      try {
        const res = await api.listEvents();
        const nextList = res.events || [];
        if (notifyChanges && prevStatusMapRef.current) {
          for (const ev of nextList) {
            const prev = prevStatusMapRef.current.get(ev.eventId);
            if (prev && prev.status === 'OPEN' && ev.status === 'DRAWN') {
              showToast(`"${ev.name}" draw is ready! Open it to reveal your match.`);
            } else if (prev && prev.participantStatus === 'ACTIVE' && ev.participantStatus === 'DROPPED') {
              showToast(`You were removed or left "${ev.name}".`, 'info');
            }
          }
        }
        prevStatusMapRef.current = new Map(
          nextList.map((ev) => [
            ev.eventId,
            { status: ev.status, participantStatus: ev.participantStatus },
          ])
        );
        setEvents(nextList);
      } catch (err) {
        if (!silent) {
          setError(err.message || 'Could not load events.');
        }
      } finally {
        inFlightRef.current = false;
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadEvents({ silent: false, notifyChanges: false });
  }, [loadEvents]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        loadEvents({ silent: true, notifyChanges: true });
      }
    }, 8000);

    const handleVisibleOrFocus = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        loadEvents({ silent: true, notifyChanges: true });
      }
    };

    window.addEventListener('focus', handleVisibleOrFocus);
    document.addEventListener('visibilitychange', handleVisibleOrFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleVisibleOrFocus);
      document.removeEventListener('visibilitychange', handleVisibleOrFocus);
    };
  }, [loadEvents]);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setError('');
    setDeleting(true);
    try {
      await api.deleteEvent(deleteTarget.eventId);
      setEvents((prev) => prev.filter((ev) => ev.eventId !== deleteTarget.eventId));
      showToast(`Deleted "${deleteTarget.name}".`, 'info');
      setDeleteTarget(null);
    } catch (err) {
      setDeleteTarget(null);
      setError(err.message || 'Could not delete event.');
    } finally {
      setDeleting(false);
    }
  }

  const activeEvents = events.filter((ev) => ev.status !== 'COMPLETED');
  const completedEvents = events.filter((ev) => ev.status === 'COMPLETED');

  const visibleEvents =
    filter === 'active' ? activeEvents : filter === 'completed' ? completedEvents : events;

  return (
    <motion.div
      className={styles.page}
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      <div className={styles.header}>
        <div>
          <h1 className={styles.heading}>
            {isWishlistView ? 'My Wishlists by Event' : 'My Events'}
          </h1>
          <p className={styles.sub}>
            {isWishlistView
              ? 'Open any exchange below to add, edit, or organize your private wishlist for your Secret Santa.'
              : 'Browse active and completed Secret Santa exchanges you organize or participate in.'}
          </p>
        </div>

        <Link to="/events/new">
          <Button>
            <PlusCircle size={16} aria-hidden="true" />
            Create Event
          </Button>
        </Link>
      </div>

      {isWishlistView && (
        <TicketCard
          illustration={ornamentImgTwo}
          stubTone="cream"
          stubLabel="PRIVATE"
          stubSize="sm"
          stubBarcode={false}
        >
          <div className={styles.wishlistBanner}>
            <Heart size={16} className={styles.wishlistIcon} aria-hidden="true" />
            <span>
              Wishlists are private per exchange — only your assigned Secret Santa can see your
              items once names are drawn.
            </span>
          </div>
        </TicketCard>
      )}

      <div className={styles.tabs} role="tablist" aria-label="Filter events">
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'active'}
          onClick={() => setFilter('active')}
          className={`${styles.tab} ${filter === 'active' ? styles.tabActive : ''}`}
        >
          Active ({activeEvents.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'completed'}
          onClick={() => setFilter('completed')}
          className={`${styles.tab} ${filter === 'completed' ? styles.tabActive : ''}`}
        >
          Completed ({completedEvents.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          onClick={() => setFilter('all')}
          className={`${styles.tab} ${filter === 'all' ? styles.tabActive : ''}`}
        >
          All ({events.length})
        </button>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {loading ? (
        <div className={styles.grid}>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      ) : visibleEvents.length === 0 ? (
        <TicketCard
          illustration={emptyTreeImg}
          stubTone="cream"
          stubLabel="EMPTY"
          stubSize="md"
        >
          <EmptyState
            icon={CalendarDays}
            title={
              filter === 'completed'
                ? 'No completed events yet'
                : 'No active events found'
            }
            description={
              filter === 'completed'
                ? 'Finished exchanges will appear here once completed.'
                : 'Create a new Secret Santa event or join using an invitation code.'
            }
            action={
              filter !== 'completed' ? (
                <Link to="/events/new">
                  <Button>Create Event</Button>
                </Link>
              ) : undefined
            }
          />
        </TicketCard>
      ) : (
        <div className={styles.grid}>
          {visibleEvents.map((ev, idx) => (
            <EventCard
              key={ev.eventId}
              event={ev}
              variant="vintage"
              ornamentVariant={isWishlistView ? 2 : (idx % 2) + 1}
              onDelete={ev.isOrganizer ? (target) => setDeleteTarget(target) : undefined}
            />
          ))}
        </div>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete "${deleteTarget.name}"?` : 'Delete Event?'}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleConfirmDelete}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', margin: 0 }}>
          This permanently deletes the event, participants, exclusion rules, wishlists, and any
          Secret Santa assignments. This action cannot be undone.
        </p>
      </Modal>
    </motion.div>
  );
}
