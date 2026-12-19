import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import DashboardPage from '../src/pages/DashboardPage';
import EventsPage from '../src/pages/EventsPage';
import CreateEventPage from '../src/pages/CreateEventPage';
import JoinPage from '../src/pages/JoinPage';

const mockApi = vi.hoisted(() => ({
  listEvents: vi.fn(),
  createEvent: vi.fn(),
  deleteEvent: vi.fn(),
  getInvite: vi.fn(),
  joinInvite: vi.fn(),
}));

vi.mock('../src/api/apiClient', () => ({
  api: mockApi,
}));

vi.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({ user: { userId: 'u-1', name: 'Sumit', email: 'sumit@example.com' } }),
}));

describe('Frontend Step 3 pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows empty state on DashboardPage when user has no events', async () => {
    mockApi.listEvents.mockResolvedValue({ events: [] });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/no secret santa events yet/i)).toBeInTheDocument();
  });

  it('separates organized and joined events on DashboardPage', async () => {
    mockApi.listEvents.mockResolvedValue({
      events: [
        {
          eventId: 'e1',
          name: 'Office Exchange',
          budget: 500,
          currency: 'INR',
          status: 'OPEN',
          isOrganizer: true,
          participantStatus: 'ACTIVE',
        },
        {
          eventId: 'e2',
          name: 'College Friends',
          budget: 1000,
          currency: 'INR',
          status: 'DRAWN',
          isOrganizer: false,
          participantStatus: 'ACTIVE',
        },
      ],
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Organized by You')).toBeInTheDocument();
    expect(screen.getByText('Events You Joined')).toBeInTheDocument();
    expect(screen.getAllByText('Office Exchange').length).toBeGreaterThan(0);
    expect(screen.getAllByText('College Friends').length).toBeGreaterThan(0);
  });

  it('filters active vs completed events on EventsPage', async () => {
    mockApi.listEvents.mockResolvedValue({
      events: [
        {
          eventId: 'e1',
          name: 'Active Exchange',
          budget: 500,
          currency: 'INR',
          status: 'OPEN',
          isOrganizer: true,
        },
        {
          eventId: 'e2',
          name: 'Past Exchange',
          budget: 500,
          currency: 'INR',
          status: 'COMPLETED',
          isOrganizer: true,
        },
      ],
    });

    render(
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Active Exchange')).toBeInTheDocument();
    expect(screen.queryByText('Past Exchange')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /completed/i }));
    expect(screen.getByText('Past Exchange')).toBeInTheDocument();
    expect(screen.queryByText('Active Exchange')).not.toBeInTheDocument();

    // Organizer can delete an event from My Events after confirmation
    mockApi.deleteEvent.mockResolvedValue({ deleted: true, eventId: 'e2' });
    fireEvent.click(screen.getByRole('button', { name: /delete past exchange/i }));
    expect(await screen.findByRole('dialog')).toHaveTextContent(/delete "past exchange"\?/i);
    fireEvent.click(screen.getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(mockApi.deleteEvent).toHaveBeenCalledWith('e2');
    });
    expect(screen.queryByText('Past Exchange')).not.toBeInTheDocument();
  });

  it('submits CreateEventPage with currency dropdown, description, live preview, and navigates to created event', async () => {
    mockApi.createEvent.mockResolvedValue({ event: { eventId: 'ev-99' } });

    render(
      <MemoryRouter initialEntries={['/events/new']}>
        <Routes>
          <Route path="/events/new" element={<CreateEventPage />} />
          <Route path="/events/:eventId" element={<p>Event Created Page</p>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/event name/i), {
      target: { value: 'Winter Team Gift' },
    });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: 'Ship before Friday' },
    });
    fireEvent.change(screen.getByLabelText(/currency/i), {
      target: { value: 'USD' },
    });

    // Live preview mirrors typed title and selected currency without fabricating data
    expect(screen.getByText('Winter Team Gift')).toBeInTheDocument();
    expect(screen.getByText('USD 500')).toBeInTheDocument();

    // Schedule validation blocks exchangeDate before registrationDeadline
    fireEvent.change(screen.getByLabelText(/registration deadline/i), {
      target: { value: '2026-12-24T12:00' },
    });
    fireEvent.change(screen.getByLabelText(/exchange date/i), {
      target: { value: '2026-12-20T12:00' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create event/i }));
    expect(
      await screen.findByText(/exchange date must be on or after the registration deadline/i)
    ).toBeInTheDocument();
    expect(mockApi.createEvent).not.toHaveBeenCalled();

    // Fix exchangeDate and submit
    fireEvent.change(screen.getByLabelText(/exchange date/i), {
      target: { value: '2026-12-26T12:00' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(mockApi.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Winter Team Gift',
          description: 'Ship before Friday',
          budget: 500,
          currency: 'USD',
        })
      );
    });
    expect(await screen.findByText('Event Created Page')).toBeInTheDocument();
  });

  it('previews event on JoinPage from invite code route', async () => {
    mockApi.getInvite.mockResolvedValue({
      event: {
        eventId: 'ev-1',
        name: 'Team Santa',
        description: 'Across 3 cities',
        budget: 750,
        currency: 'INR',
        status: 'OPEN',
      },
      alreadyJoined: false,
    });

    render(
      <MemoryRouter initialEntries={['/join/abc123']}>
        <Routes>
          <Route path="/join/:inviteCode" element={<JoinPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Team Santa')).toBeInTheDocument();
    expect(screen.getByText('Across 3 cities')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /join secret santa event/i })).toBeInTheDocument();
  });
});
