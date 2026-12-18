import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, PlusCircle, Ticket } from 'lucide-react';
import { api } from '../api/apiClient';
import { useAuth } from '../auth/AuthContext';
import { Alert, Button, Card, EmptyState } from '../components/common';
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
  const upcoming = events.filter(
    (ev) => ev.status !== 'COMPLETED' && (!ev.exchangeDate || Date.parse(ev.exchangeDate) >= Date.now())
  );

  return (
    <div className={styles.page}>
      <div className={styles.heroBar}>
        <div>
          <h1 className={styles.heading}>
            Welcome{user?.name ? `, ${user.name}` : ''}
          </h1>
          <p className={styles.subheading}>
            Track your active Secret Santa exchanges, wishlists, and upcoming gift dates.
          </p>
        </div>

        <div className={styles.actions}>
          <Link to="/join">
            <Button variant="secondary">
              <Ticket size={16} aria-hidden="true" />
              Join Event
            </Button>
          </Link>
          <Link to="/events/new">
            <Button>
              <PlusCircle size={16} aria-hidden="true" />
              Create Event
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <Alert tone="error">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
            <span>{error}</span>
            <Button variant="secondary" size="sm" onClick={loadEvents}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {loading ? (
        <div className={styles.loading}>Loading your exchanges...</div>
      ) : (
        <>
          <div className={styles.statsGrid}>
            <Card>
              <div className={styles.statLabel}>Events Organized</div>
              <div className={styles.statValue}>{organized.length}</div>
            </Card>
            <Card>
              <div className={styles.statLabel}>Events Joined</div>
              <div className={styles.statValue}>{joined.length}</div>
            </Card>
            <Card>
              <div className={styles.statLabel}>Upcoming Exchanges</div>
              <div className={styles.statValue}>{upcoming.length}</div>
            </Card>
          </div>

          {events.length === 0 ? (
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
          ) : (
            <>
              {upcoming.length > 0 && (
                <section className={styles.section} aria-labelledby="dash-upcoming">
                  <div className={styles.sectionHeader}>
                    <h2 id="dash-upcoming" className={styles.sectionTitle}>
                      Upcoming Gift Exchanges
                    </h2>
                    <Link to="/events" style={{ fontSize: '0.86rem', fontWeight: 600 }}>
                      View all
                    </Link>
                  </div>
                  <div className={styles.cardsGrid}>
                    {upcoming.slice(0, 4).map((ev) => (
                      <EventCard key={ev.eventId} event={ev} />
                    ))}
                  </div>
                </section>
              )}

              {organized.length > 0 && (
                <section className={styles.section} aria-labelledby="dash-organized">
                  <h2 id="dash-organized" className={styles.sectionTitle}>
                    Organized by You
                  </h2>
                  <div className={styles.cardsGrid}>
                    {organized.map((ev) => (
                      <EventCard key={ev.eventId} event={ev} />
                    ))}
                  </div>
                </section>
              )}

              {joined.length > 0 && (
                <section className={styles.section} aria-labelledby="dash-joined">
                  <h2 id="dash-joined" className={styles.sectionTitle}>
                    Events You Joined
                  </h2>
                  <div className={styles.cardsGrid}>
                    {joined.map((ev) => (
                      <EventCard key={ev.eventId} event={ev} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
