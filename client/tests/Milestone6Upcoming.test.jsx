import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import UpcomingEventsPanel, {
  getDayCountdownText,
  getUpcomingEvents,
} from '../src/components/dashboard/UpcomingEventsPanel';

describe('Milestone 6: Upcoming 5 Events Panel', () => {
  it('sorts chronologically, excludes completed/cancelled/withdrawn, and caps at 5 items', () => {
    const refDate = new Date(2026, 11, 19); // Dec 19, 2026
    const rawEvents = [
      { eventId: 'past', name: 'Past Swap', exchangeDate: '2026-12-10', status: 'OPEN', isOrganizer: true },
      { eventId: 'comp', name: 'Completed Swap', exchangeDate: '2026-12-22', status: 'COMPLETED', isOrganizer: true },
      { eventId: 'canc', name: 'Cancelled Swap', exchangeDate: '2026-12-23', status: 'CANCELLED', isOrganizer: true },
      {
        eventId: 'drop',
        name: 'Withdrawn Swap',
        exchangeDate: '2026-12-24',
        status: 'OPEN',
        isOrganizer: false,
        participantStatus: 'DROPPED',
      },
      { eventId: 'e6', name: 'New Year Eve', exchangeDate: '2026-12-31', status: 'OPEN', isOrganizer: false, participantStatus: 'ACTIVE' },
      { eventId: 'e1', name: 'Today Swap', exchangeDate: '2026-12-19', status: 'DRAWN', isOrganizer: true, participantStatus: 'ACTIVE' },
      { eventId: 'e3', name: 'Christmas Eve', exchangeDate: '2026-12-24', status: 'OPEN', isOrganizer: false, participantStatus: 'ACTIVE' },
      { eventId: 'e2', name: 'Tomorrow Swap', exchangeDate: '2026-12-20', status: 'OPEN', isOrganizer: true, participantStatus: 'ACTIVE' },
      { eventId: 'e5', name: 'Boxing Day', exchangeDate: '2026-12-26', status: 'OPEN', isOrganizer: false, participantStatus: 'ACTIVE' },
      { eventId: 'e4', name: 'Christmas Day', exchangeDate: '2026-12-25', status: 'DRAWN', isOrganizer: true, participantStatus: 'ACTIVE' },
    ];

    const result = getUpcomingEvents(rawEvents, 5, refDate);
    expect(result.map((e) => e.eventId)).toEqual(['e1', 'e2', 'e3', 'e4', 'e5']);
    expect(getDayCountdownText('2026-12-19', refDate)).toBe('Today');
    expect(getDayCountdownText('2026-12-20', refDate)).toBe('In 1 day');
    expect(getDayCountdownText('2026-12-25', refDate)).toBe('In 6 days');
  });

  it('renders honest empty state when user has zero upcoming events', () => {
    render(
      <MemoryRouter>
        <UpcomingEventsPanel events={[]} loading={false} referenceDate={new Date(2026, 11, 19)} />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Upcoming 5 Events' })).toBeInTheDocument();
    expect(screen.getByText('No upcoming exchanges yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create Event' })).toHaveAttribute('href', '/events/new');
  });

  it('renders up to 5 upcoming events with countdown, role, status, and dashboard link', () => {
    const refDate = new Date(2026, 11, 19);
    const events = [
      {
        eventId: 'e1',
        name: 'Office Secret Santa',
        exchangeDate: '2026-12-25',
        status: 'DRAWN',
        isOrganizer: true,
        participantStatus: 'ACTIVE',
      },
      {
        eventId: 'e2',
        name: 'College Cousins Swap',
        exchangeDate: '2026-12-20',
        status: 'OPEN',
        isOrganizer: false,
        participantStatus: 'ACTIVE',
      },
    ];

    render(
      <MemoryRouter>
        <UpcomingEventsPanel events={events} loading={false} referenceDate={refDate} />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /College Cousins Swap/i })).toHaveAttribute('href', '/events/e2');
    expect(screen.getByRole('link', { name: /Office Secret Santa/i })).toHaveAttribute('href', '/events/e1');
    expect(screen.getByText('In 1 day')).toBeInTheDocument();
    expect(screen.getByText('In 6 days')).toBeInTheDocument();
    expect(screen.getByText('Organizer')).toBeInTheDocument();
    expect(screen.getByText('Participant')).toBeInTheDocument();
  });
});
