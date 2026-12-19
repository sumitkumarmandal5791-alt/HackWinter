import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import LandingPage from '../src/pages/LandingPage';

vi.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}));

describe('Milestone 2: Cinematic LandingPage', () => {
  it('renders hero heading, CTAs, all required sections, and respects unmount cleanup', () => {
    const { unmount } = render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /make christmas more magical\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /create your exchange/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /join an exchange/i })).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: /how it works/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /create an event/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /invite your friends/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /discover your secret santa/i })).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: /why secret santa, sorted\?/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Private Wishlists')).toBeInTheDocument();
    expect(screen.getByText('Smart Matching')).toBeInTheDocument();
    expect(screen.getByText('Exclusion Rules')).toBeInTheDocument();
    expect(screen.getByText('Cross-City Exchanges')).toBeInTheDocument();
    expect(screen.getByText('Secure Assignment Reveals')).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: /ready to make someone's christmas special\?/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /create an event/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /join an event/i })).toBeInTheDocument();

    unmount();
  });
});
