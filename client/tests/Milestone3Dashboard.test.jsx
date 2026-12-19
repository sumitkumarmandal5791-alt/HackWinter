import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import AppLayout from '../src/layouts/AppLayout';
import DashboardPage from '../src/pages/DashboardPage';

const mockApi = vi.hoisted(() => ({
  listEvents: vi.fn(),
}));

vi.mock('../src/api/apiClient', () => ({
  api: mockApi,
}));

vi.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({
    user: { userId: 'u-1', name: 'Sumit', email: 'sumit@example.com' },
    isConfigured: true,
    logout: vi.fn(),
  }),
}));

describe('Milestone 3: Dashboard layout & pastel pink sidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all expected sidebar navigation items and sign out in AppLayout', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppLayout>
          <div>Dashboard body</div>
        </AppLayout>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByRole('link', { name: 'My Events' })).toHaveAttribute('href', '/events');
    expect(screen.getByRole('link', { name: 'Create Event' })).toHaveAttribute('href', '/events/new');
    expect(screen.getByRole('link', { name: 'Join Event' })).toHaveAttribute('href', '/join');
    expect(screen.getByRole('link', { name: 'Wishlist' })).toHaveAttribute(
      'href',
      '/events?view=wishlists'
    );
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/profile');
    expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument();
  });

  it('renders personalized greeting, welcome banner, feature cards, and notifications popover', async () => {
    mockApi.listEvents.mockResolvedValue({
      events: [
        {
          eventId: 'e1',
          name: 'HackWinter Gift Swap',
          budget: 500,
          currency: 'INR',
          exchangeDate: '2026-12-25T18:00:00Z',
          status: 'DRAWN',
          isOrganizer: true,
          participantStatus: 'ACTIVE',
        },
      ],
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Hello, Sumit!' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your Secret Santa' })).toBeInTheDocument();
    expect(screen.getByText('Create an Exchange')).toBeInTheDocument();
    expect(screen.getByText('Join an Exchange')).toBeInTheDocument();
    expect(screen.getByText('My Wishlist')).toBeInTheDocument();
    expect(screen.getByLabelText('Calendar and upcoming exchanges')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /notifications/i }));
    expect(await screen.findByText('HackWinter Gift Swap is drawn')).toBeInTheDocument();
  });
});
