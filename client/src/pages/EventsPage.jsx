import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, PlusCircle } from 'lucide-react';
import { api } from '../api/apiClient';
import { Alert, Button, EmptyState } from '../components/common';
import EventCard from '../components/events/EventCard';
import styles from './EventsPage.module.css';

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState('active'); // 'active' | 'completed' | 'all'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listEvents();
      setEvents(res.events || []);
    } catch (err) {
      setError(err.message || 'Could not load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const activeEvents = events.filter((ev) => ev.status !== 'COMPLETED');
  const completedEvents = events.filter((ev) => ev.status === 'COMPLETED');

  const visibleEvents =
    filter === 'active' ? activeEvents : filter === 'completed' ? completedEvents : events;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.heading}>My Events</h1>
          <p className={styles.sub}>
            Browse active and completed Secret Santa exchanges you organize or participate in.
          </p>
        </div>

        <Link to="/events/new">
          <Button>
            <PlusCircle size={16} aria-hidden="true" />
            Create Event
          </Button>
        </Link>
      </div>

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
        <div className={styles.loading}>Loading events...</div>
      ) : visibleEvents.length === 0 ? (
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
      ) : (
        <div className={styles.grid}>
          {visibleEvents.map((ev) => (
            <EventCard key={ev.eventId} event={ev} />
          ))}
        </div>
      )}
    </div>
  );
}
