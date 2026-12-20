import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift } from 'lucide-react';
import { api } from '../api/apiClient';
import { useAuth } from '../auth/AuthContext';
import { useToast } from '../context/ToastContext';
import emptyTreeImg from '../assets/illustrations/empty-tree.webp';
import vanTreeImg from '../assets/illustrations/van-tree.png';
import { Alert, Button, EmptyState, SkeletonCard, TicketCard } from '../components/common';
import { ChristmasCalendar } from '../components/calendar';
import {
  DashboardHeader,
  FeatureCards,
  UpcomingEventsPanel,
  WelcomeBanner,
} from '../components/dashboard';
import { GiftIdeasSection } from '../components/gifts';
import EventCard from '../components/events/EventCard';
import styles from './DashboardPage.module.css';

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
              showToast(`You are no longer active in "${ev.name}".`, 'info');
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
          setError(err.message || 'Could not load your dashboard.');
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

  const sortLatestFirst = (list) =>
    [...list].sort((a, b) => {
      const tsB = Date.parse(b.createdAt || b.joinedAt || b.exchangeDate || 0) || 0;
      const tsA = Date.parse(a.createdAt || a.joinedAt || a.exchangeDate || 0) || 0;
      return tsB - tsA;
    });

  const organized = sortLatestFirst(events.filter((ev) => ev.isOrganizer)).slice(0, 2);
  const joined = sortLatestFirst(
    events.filter((ev) => ev.participantStatus !== null && !ev.isOrganizer)
  ).slice(0, 2);
  const activeEvents = events.filter(
    (ev) => ev.status !== 'COMPLETED' && ev.status !== 'CANCELLED'
  );
  const upcomingSorted = [...activeEvents]
    .filter((ev) => ev.exchangeDate)
    .sort((a, b) => Date.parse(a.exchangeDate) - Date.parse(b.exchangeDate));

  return (
    <div className={styles.dashboardGrid}>
      <div className={styles.mainCol}>
        <DashboardHeader user={user} events={events} />

        {error && (
          <Alert tone="error">
            <div className={styles.errorRow}>
              <span>{error}</span>
              <Button variant="secondary" size="sm" onClick={loadEvents}>
                Retry
              </Button>
            </div>
          </Alert>
        )}

        <WelcomeBanner
          activeCount={activeEvents.length}
          nextEventName={upcomingSorted[0]?.name || ''}
        />

        <FeatureCards />

        {loading ? (
          <div className={styles.cardsGrid}>
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
          </div>
        ) : events.length === 0 ? (
          <TicketCard
            illustration={emptyTreeImg}
            stubTone="cream"
            stubLabel="START HERE"
            stubSize="md"
          >
            <EmptyState
              icon={Gift}
              title="No Secret Santa events yet"
              description="Start a new exchange as an organizer or join an existing one with an invitation code."
              action={
                <div className={styles.actions}>
                  <Link to="/events/new">
                    <Button>Create Event</Button>
                  </Link>
                  <Link to="/join">
                    <Button variant="secondary">Join with Code</Button>
                  </Link>
                </div>
              }
            />
          </TicketCard>
        ) : (
          <>
            {organized.length > 0 && (
              <section className={styles.section} aria-labelledby="dash-organized">
                <div className={styles.sectionHeader}>
                  <h2 id="dash-organized" className={styles.sectionTitle}>
                    Organized by You
                  </h2>
                  <Link to="/events" className={styles.viewAllLink}>
                    View all
                  </Link>
                </div>
                <div className={styles.cardsGrid}>
                  {organized.map((ev) => (
                    <EventCard key={ev.eventId} event={ev} />
                  ))}
                </div>
              </section>
            )}

            {joined.length > 0 && (
              <section className={styles.section} aria-labelledby="dash-joined">
                <div className={styles.sectionHeader}>
                  <h2 id="dash-joined" className={styles.sectionTitle}>
                    Events You Joined
                  </h2>
                  <Link to="/events" className={styles.viewAllLink}>
                    View all
                  </Link>
                </div>
                <div className={styles.cardsGrid}>
                  {joined.map((ev) => (
                    <EventCard key={ev.eventId} event={ev} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        <GiftIdeasSection />
      </div>

      <aside className={styles.rightRail} aria-label="Calendar and upcoming exchanges">
        <ChristmasCalendar events={events} loading={loading} />
        <UpcomingEventsPanel events={events} loading={loading} />
        <div className={styles.vanWrap}>
          <img
            src={vanTreeImg}
            alt="Festive pastel pink camper van carrying a Christmas tree"
            className={styles.vanImg}
          />
        </div>
      </aside>
    </div>
  );
}
