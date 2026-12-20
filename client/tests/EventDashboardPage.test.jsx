import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import EventDashboardPage from '../src/pages/EventDashboardPage';

const mockApi = vi.hoisted(() => ({
  getEvent: vi.fn(),
  listRestrictions: vi.fn(),
  getMyWishlist: vi.fn(),
  getMyMatch: vi.fn(),
  runDraw: vi.fn(),
  completeEvent: vi.fn(),
  deleteEvent: vi.fn(),
  removeParticipant: vi.fn(),
}));

vi.mock('../src/api/apiClient', () => ({
  api: mockApi,
}));

describe('EventDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders organizer controls, blocks direct removal requiring redraw with confirmation modal', async () => {
    mockApi.getEvent.mockResolvedValue({
      event: {
        eventId: 'ev-1',
        name: 'Winter Office Exchange',
        budget: 500,
        currency: 'INR',
        status: 'DRAWN',
        inviteCode: 'WIN26',
      },
      isOrganizer: true,
      myParticipation: { status: 'ACTIVE', displayName: 'Sumit', hasWishlist: true },
      participants: [
        { userId: 'u1', displayName: 'Sumit', city: 'Pune', status: 'ACTIVE', hasWishlist: true },
        { userId: 'u2', displayName: 'Priya', city: 'Bengaluru', status: 'ACTIVE', hasWishlist: false },
        { userId: 'u3', displayName: 'Rahul', city: 'Delhi', status: 'ACTIVE', hasWishlist: true },
      ],
    });
    mockApi.listRestrictions.mockResolvedValue({ restrictions: [] });
    mockApi.getMyWishlist.mockResolvedValue({ items: [] });
    mockApi.getMyMatch.mockResolvedValue({
      event: { eventId: 'ev-1', name: 'Winter Office Exchange', budget: 500, currency: 'INR' },
      recipient: { userId: 'u2', displayName: 'Priya', city: 'Bengaluru', wishlist: [] },
    });

    const redrawErr = new Error('Confirmation required');
    redrawErr.code = 'REDRAW_REQUIRED';
    mockApi.removeParticipant.mockRejectedValueOnce(redrawErr).mockResolvedValueOnce({
      action: 'FULL_REDRAW',
      strategy: 'FULL_REDRAW_HAMILTONIAN_CYCLE',
    });

    render(
      <MemoryRouter initialEntries={['/events/ev-1']}>
        <Routes>
          <Route path="/events/:eventId" element={<EventDashboardPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Winter Office Exchange')).toBeInTheDocument();
    expect(screen.getByText(/2 of 3 ready/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /tap to reveal/i })).toBeInTheDocument();

    const removeButtons = screen.getAllByRole('button', { name: /^remove$/i });
    fireEvent.click(removeButtons[0]);

    expect(await screen.findByRole('dialog')).toHaveTextContent(/full redraw confirmation required/i);
    fireEvent.click(screen.getByRole('button', { name: /confirm full redraw/i }));

    await waitFor(() => {
      expect(mockApi.removeParticipant).toHaveBeenLastCalledWith('ev-1', 'u1', true);
    });

    mockApi.completeEvent.mockResolvedValue({ event: { eventId: 'ev-1', status: 'COMPLETED' } });
    fireEvent.click(screen.getByRole('button', { name: /mark completed/i }));
    await waitFor(() => {
      expect(mockApi.completeEvent).toHaveBeenCalledWith('ev-1');
    });
  });

  it('opens pre-draw summary confirmation modal when OPEN and runs draw on confirm', async () => {
    mockApi.getEvent.mockResolvedValue({
      event: {
        eventId: 'ev-open',
        name: 'Pre-Draw Event',
        budget: 500,
        currency: 'INR',
        status: 'OPEN',
        inviteCode: 'OPEN26',
      },
      isOrganizer: true,
      myParticipation: { status: 'ACTIVE', displayName: 'Sumit', hasWishlist: true },
      participants: [
        { userId: 'u1', displayName: 'Sumit', status: 'ACTIVE', hasWishlist: true },
        { userId: 'u2', displayName: 'Priya', status: 'ACTIVE', hasWishlist: false },
        { userId: 'u3', displayName: 'Rahul', status: 'ACTIVE', hasWishlist: true },
      ],
    });
    mockApi.listRestrictions.mockResolvedValue({ restrictions: [] });
    mockApi.getMyWishlist.mockResolvedValue({ items: [] });
    mockApi.runDraw.mockResolvedValue({ status: 'DRAWN', participantCount: 3 });

    render(
      <MemoryRouter initialEntries={['/events/ev-open']}>
        <Routes>
          <Route path="/events/:eventId" element={<EventDashboardPage />} />
        </Routes>
      </MemoryRouter>
    );

    const drawBtn = await screen.findByRole('button', { name: /run secret santa draw/i });
    fireEvent.click(drawBtn);

    expect(await screen.findByRole('dialog')).toHaveTextContent(/ready to run secret santa draw/i);
    fireEvent.click(screen.getByRole('button', { name: /generate secret santa draw/i }));

    await waitFor(() => {
      expect(mockApi.runDraw).toHaveBeenCalledWith('ev-open');
    });
  });

  it('opens delete event confirmation modal and navigates back to /events on confirm', async () => {
    mockApi.getEvent.mockResolvedValue({
      event: {
        eventId: 'ev-del',
        name: 'Delete Me Exchange',
        budget: 500,
        currency: 'INR',
        status: 'OPEN',
        inviteCode: 'DEL26',
      },
      isOrganizer: true,
      myParticipation: { status: 'ACTIVE', displayName: 'Sumit', hasWishlist: false },
      participants: [{ userId: 'u1', displayName: 'Sumit', status: 'ACTIVE', hasWishlist: false }],
    });
    mockApi.listRestrictions.mockResolvedValue({ restrictions: [] });
    mockApi.getMyWishlist.mockResolvedValue({ items: [] });
    mockApi.deleteEvent.mockResolvedValue({ deleted: true, eventId: 'ev-del' });

    render(
      <MemoryRouter initialEntries={['/events/ev-del']}>
        <Routes>
          <Route path="/events/:eventId" element={<EventDashboardPage />} />
          <Route path="/events" element={<p>My Events Index</p>} />
        </Routes>
      </MemoryRouter>
    );

    const deleteBtn = await screen.findByRole('button', { name: /delete event/i });
    fireEvent.click(deleteBtn);

    expect(await screen.findByRole('dialog')).toHaveTextContent(/delete "delete me exchange"\?/i);
    fireEvent.click(screen.getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(mockApi.deleteEvent).toHaveBeenCalledWith('ev-del');
    });
    expect(await screen.findByText('My Events Index')).toBeInTheDocument();
  });

  it('advances progress bar from OPEN -> DRAWN -> Revealed -> COMPLETED and updates UI without full reload', async () => {
    const baseParticipants = [
      { userId: 'u1', displayName: 'Sumit', status: 'ACTIVE', hasWishlist: true },
      { userId: 'u2', displayName: 'Priya', status: 'ACTIVE', hasWishlist: true },
      { userId: 'u3', displayName: 'Rahul', status: 'ACTIVE', hasWishlist: true },
    ];

    mockApi.getEvent
      .mockResolvedValueOnce({
        event: { eventId: 'ev-prog', name: 'Progress Swap', budget: 500, currency: 'INR', status: 'OPEN', inviteCode: 'PRG1' },
        isOrganizer: true,
        myParticipation: { userId: 'u1', status: 'ACTIVE', displayName: 'Sumit', hasWishlist: true },
        participants: baseParticipants,
      })
      .mockResolvedValueOnce({
        event: { eventId: 'ev-prog', name: 'Progress Swap', budget: 500, currency: 'INR', status: 'DRAWN', inviteCode: 'PRG1' },
        isOrganizer: true,
        myParticipation: { userId: 'u1', status: 'ACTIVE', displayName: 'Sumit', hasWishlist: true },
        participants: baseParticipants,
      })
      .mockResolvedValueOnce({
        event: { eventId: 'ev-prog', name: 'Progress Swap', budget: 500, currency: 'INR', status: 'COMPLETED', inviteCode: 'PRG1' },
        isOrganizer: true,
        myParticipation: { userId: 'u1', status: 'ACTIVE', displayName: 'Sumit', hasWishlist: true },
        participants: baseParticipants,
      });

    mockApi.listRestrictions.mockResolvedValue({ restrictions: [] });
    mockApi.getMyWishlist.mockResolvedValue({ items: [] });
    mockApi.getMyMatch.mockResolvedValue({
      event: { eventId: 'ev-prog', name: 'Progress Swap', budget: 500, currency: 'INR' },
      recipient: { userId: 'u2', displayName: 'Priya', city: 'Pune', wishlist: [] },
    });
    mockApi.runDraw.mockResolvedValue({ status: 'DRAWN', participantCount: 3 });
    mockApi.completeEvent.mockResolvedValue({ event: { eventId: 'ev-prog', status: 'COMPLETED' } });

    localStorage.clear();

    render(
      <MemoryRouter initialEntries={['/events/ev-prog']}>
        <Routes>
          <Route path="/events/:eventId" element={<EventDashboardPage />} />
        </Routes>
      </MemoryRouter>
    );

    const bar = await screen.findByRole('progressbar', { name: /event exchange progress/i });
    expect(bar).toHaveAttribute('aria-valuenow', '45');

    // Organizer runs draw -> bar jumps to 72%
    fireEvent.click(screen.getByRole('button', { name: /run secret santa draw/i }));
    fireEvent.click(await screen.findByRole('button', { name: /generate secret santa draw/i }));

    await waitFor(() => {
      expect(screen.getByRole('progressbar', { name: /event exchange progress/i })).toHaveAttribute('aria-valuenow', '72');
    });

    // Participant reveals match -> bar advances to 88%
    fireEvent.click(await screen.findByRole('button', { name: /tap to reveal/i }));
    await waitFor(() => {
      expect(screen.getByRole('progressbar', { name: /event exchange progress/i })).toHaveAttribute('aria-valuenow', '88');
    });

    // Organizer completes exchange -> bar reaches 100%
    fireEvent.click(screen.getByRole('button', { name: /mark completed/i }));
    await waitFor(() => {
      expect(screen.getByRole('progressbar', { name: /event exchange progress/i })).toHaveAttribute('aria-valuenow', '100');
    });
  });
});
