import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import EventsPage from '../src/pages/EventsPage';
import ProfilePage from '../src/pages/ProfilePage';

const mockApi = vi.hoisted(() => ({
  listEvents: vi.fn(),
  getMe: vi.fn(),
  updateMe: vi.fn(),
}));

vi.mock('../src/api/apiClient', () => ({
  api: mockApi,
}));

describe('Milestone 7: Remaining application pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays wishlist guidance on EventsPage when navigated from Wishlist sidebar link', async () => {
    mockApi.listEvents.mockResolvedValue({ events: [] });

    render(
      <MemoryRouter initialEntries={['/events?view=wishlists']}>
        <Routes>
          <Route path="/events" element={<EventsPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'My Wishlists by Event' })).toBeInTheDocument();
    expect(screen.getByText(/Wishlists are private per exchange/i)).toBeInTheDocument();
    expect(await screen.findByText('No active events found')).toBeInTheDocument();
  });

  it('loads and updates Profile & Preferences cleanly', async () => {
    mockApi.getMe.mockResolvedValue({
      user: { userId: 'u-1', name: 'Sumit', email: 'sumit@example.com', city: 'Pune' },
    });
    mockApi.updateMe.mockResolvedValue({ ok: true });

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: /Profile & Preferences/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveValue('sumit@example.com');

    fireEvent.change(screen.getByLabelText('Display Name *'), { target: { value: 'Sumit Kumar' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Profile' }));

    await waitFor(() => {
      expect(mockApi.updateMe).toHaveBeenCalledWith({ name: 'Sumit Kumar', city: 'Pune' });
    });
    expect(await screen.findByText('Profile updated.')).toBeInTheDocument();
  });
});
