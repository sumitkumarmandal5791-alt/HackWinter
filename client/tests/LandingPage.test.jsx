import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import LandingPage from '../src/pages/LandingPage';

vi.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}));

describe('LandingPage', () => {
  it('renders hero image, CTAs, How It Works, and Features overview', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    const heroImg = screen.getByAltText(/secret santa illustration/i);
    expect(heroImg).toBeInTheDocument();
    expect(heroImg.getAttribute('src')).toContain('secret-santa-hero');

    expect(screen.getByRole('link', { name: /create event/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /join event/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /how it works/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /built for real group exchanges/i })).toBeInTheDocument();
  });
});
