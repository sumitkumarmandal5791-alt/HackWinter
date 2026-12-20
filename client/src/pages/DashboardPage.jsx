import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift } from 'lucide-react';
import { api } from '../api/apiClient';
import { useAuth } from '../auth/AuthContext';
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
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listEvents();
      setEvents(res.events || []);
    } catch (err) {
      setError(err.message || 'Could not load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const organized = events.filter((ev) => ev.isOrganizer);
  const joined = events.filter((ev) => ev.participantStatus !== null && !ev.isOrganizer);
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
