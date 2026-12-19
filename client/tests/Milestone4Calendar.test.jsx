import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { ChristmasCalendar } from '../src/components/calendar';
import {
  buildMonthGrid,
  parseEventLocalDateKey,
  shiftMonth,
} from '../src/utils/calendarUtils';

describe('Milestone 4: Interactive Christmas Calendar', () => {
  it('handles leap years, month/year boundaries, and timezone-safe date-only strings', () => {
    const feb2024 = buildMonthGrid(2024, 1); // Feb 2024 (leap year)
    const feb2026 = buildMonthGrid(2026, 1); // Feb 2026 (non-leap year)

    expect(feb2024.some((cell) => cell.dateKey === '2024-02-29' && cell.inCurrentMonth)).toBe(true);
    expect(feb2026.some((cell) => cell.dateKey === '2026-02-29' && cell.inCurrentMonth)).toBe(false);

    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, monthIndex: 0 });
    expect(shiftMonth(2027, 0, -1)).toEqual({ year: 2026, monthIndex: 11 });

    expect(parseEventLocalDateKey('2026-12-25')).toBe('2026-12-25');
  });

  it('marks multiple events on a date with a Santa hat and displays all events on click', () => {
    const initialDate = new Date(2026, 11, 15); // Dec 15, 2026
    const events = [
      {
        eventId: 'e1',
        name: 'Office Exchange',
        exchangeDate: '2026-12-25',
        status: 'OPEN',
        isOrganizer: true,
        participantStatus: 'ACTIVE',
      },
      {
        eventId: 'e2',
        name: 'Family Gift Swap',
        exchangeDate: '2026-12-25',
        status: 'DRAWN',
        isOrganizer: false,
        participantStatus: 'ACTIVE',
      },
      {
        eventId: 'e3',
        name: 'Dorm Secret Santa',
        exchangeDate: '2026-12-25',
        status: 'OPEN',
        isOrganizer: false,
        participantStatus: 'ACTIVE',
      },
    ];

    render(
      <MemoryRouter>
        <ChristmasCalendar events={events} initialDate={initialDate} />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument();

    const dec25Btn = screen.getByRole('gridcell', { name: /Dec 25, 2026, 3 exchanges/i });
    expect(dec25Btn).toHaveTextContent('3');
    fireEvent.click(dec25Btn);

    expect(screen.getByText('Office Exchange')).toBeInTheDocument();
    expect(screen.getByText('Family Gift Swap')).toBeInTheDocument();
    expect(screen.getByText('Dorm Secret Santa')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Office Exchange/i })).toHaveAttribute('href', '/events/e1');

    // Clicking an empty day shows empty state
    fireEvent.click(screen.getByRole('gridcell', { name: 'Dec 10, 2026' }));
    expect(screen.getByText('No exchanges scheduled for Dec 10, 2026.')).toBeInTheDocument();
  });

  it('navigates across months/years and removes Santa hat only when all date events withdraw', () => {
    const initialDate = new Date(2026, 11, 15);
    const twoEvents = [
      {
        eventId: 'e1',
        name: 'Team Exchange',
        exchangeDate: '2026-12-25',
        status: 'OPEN',
        isOrganizer: false,
        participantStatus: 'ACTIVE',
      },
      {
        eventId: 'e2',
        name: 'Club Exchange',
        exchangeDate: '2026-12-25',
        status: 'DRAWN',
        isOrganizer: false,
        participantStatus: 'ACTIVE',
      },
    ];

    const { rerender } = render(
      <MemoryRouter>
        <ChristmasCalendar events={twoEvents} initialDate={initialDate} />
      </MemoryRouter>
    );

    // Navigate forward into Jan 2027 and back
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'January 2027' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument();

    // User withdraws from e1 while e2 remains active -> Dec 25 remains marked with 1 exchange
    rerender(
      <MemoryRouter>
        <ChristmasCalendar
          events={[
            { ...twoEvents[0], participantStatus: 'DROPPED' },
            twoEvents[1],
          ]}
          initialDate={initialDate}
        />
      </MemoryRouter>
    );
    expect(screen.getByRole('gridcell', { name: /Dec 25, 2026, 1 exchange/i })).toBeInTheDocument();

    // User also withdraws from e2 -> Dec 25 marker disappears cleanly
    rerender(
      <MemoryRouter>
        <ChristmasCalendar
          events={[
            { ...twoEvents[0], participantStatus: 'DROPPED' },
            { ...twoEvents[1], participantStatus: 'DROPPED' },
          ]}
          initialDate={initialDate}
        />
      </MemoryRouter>
    );
    expect(screen.getByRole('gridcell', { name: 'Dec 25, 2026' })).toBeInTheDocument();
  });
});
