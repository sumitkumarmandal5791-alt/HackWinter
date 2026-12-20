import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import LandingPage from '../src/pages/LandingPage';
import HowItWorksPage from '../src/pages/HowItWorksPage';
import PublicLayout from '../src/layouts/PublicLayout';

let mockUser = null;

vi.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({ user: mockUser }),
}));

describe('LandingPage — Editorial Hero, Showcase & Gift Guides, Welcome & Wishlist', () => {
  beforeEach(() => {
    mockUser = null;
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the ribbon hero with question and single Create Event card (no rules panel), plus Sections 2 and 3', () => {
    const { container, unmount } = render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    // Section 1: Ribbon Hero -> Main Question -> Single Clickable Greeting Card (/events/new)
    expect(
      screen.getByRole('heading', { name: /are you the secret santa\?/i })
    ).toBeInTheDocument();
    expect(screen.getByText('ARE YOU THE')).toBeInTheDocument();
    expect(screen.getByText('Secret Santa?')).toBeInTheDocument();

    const greetingCardLink = screen.getByRole('link', {
      name: /happy christmas 2026.*make this year magical/i,
    });
    expect(greetingCardLink).toHaveAttribute('href', '/events/new');
    expect(screen.getByText('HAPPY CHRISTMAS 2026')).toBeInTheDocument();
    expect(screen.getByText('MAKE THIS YEAR MAGICAL')).toBeInTheDocument();

    // No rules panel, duplicate CTAs, or old moon/sleigh hero elements
    expect(container.querySelector('[data-gsap="hero-rules"]')).toBeNull();
    expect(screen.queryByRole('img', { name: /how to run secret santa/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /join an exchange/i })).toBeNull();
    expect(container.querySelector('[data-gsap="moon"]')).toBeNull();
    expect(container.querySelector('[data-gsap="sleigh"]')).toBeNull();

    // Section 2 Left: Secret Santa, Sorted showcase
    expect(
      screen.getByRole('heading', { name: /your christmas exchange, beautifully organised\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /secret santa, sorted editorial product showcase/i })
    ).toBeInTheDocument();

    // Section 2 Right: Gift Guides sequence (Cover -> For Her -> For Him -> The Host -> Cover)
    expect(screen.getByRole('heading', { name: 'Gift Guides' })).toBeInTheDocument();
    expect(screen.getAllByText('1 / 4').length).toBeGreaterThanOrEqual(1);

    const advanceGuide = () => {
      fireEvent.click(screen.getByRole('button', { name: /next gift guide/i }));
      act(() => {
        vi.advanceTimersByTime(250);
      });
    };

    advanceGuide();
    expect(screen.getByRole('heading', { name: 'For Her' })).toBeInTheDocument();

    advanceGuide();
    expect(screen.getByRole('heading', { name: 'For Him' })).toBeInTheDocument();

    advanceGuide();
    expect(screen.getByRole('heading', { name: 'The Host' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /previous gift guide/i }));
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.getByRole('heading', { name: 'For Him' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /return to gift guides cover/i }));
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.getByRole('heading', { name: 'Gift Guides' })).toBeInTheDocument();

    // Section 3 Left: Christmas Welcome Sequence
    expect(
      screen.getByRole('heading', { name: /so glad that you're here!/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /frame 1: we are sooooo/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /frame 4: glad that you are here/i }));
    expect(screen.getByText(/\.\.\.\s*oooo glad that you're here/i)).toBeInTheDocument();

    // Section 3 Right: Wishlist artwork & clickable card CTA
    expect(screen.getByRole('img', { name: /the wishlist/i })).toBeInTheDocument();
    expect(screen.getByText('Come make')).toBeInTheDocument();
    expect(screen.getByText('THE WISHLIST')).toBeInTheDocument();
    expect(screen.queryByText(/share your holiday gift hints privately/i)).toBeNull();
    const guestWishlistCta = screen.getByRole('link', { name: /come make the wishlist/i });
    expect(guestWishlistCta).toHaveAttribute('href', '/auth?mode=register');

    unmount();
  });

  it('links COME MAKE THE WISHLIST directly to /events?view=wishlists when authenticated', () => {
    mockUser = { userId: 'u-1', name: 'Ravi' };

    const { unmount } = render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    const authWishlistCta = screen.getByRole('link', { name: /come make the wishlist/i });
    expect(authWishlistCta).toHaveAttribute('href', '/events?view=wishlists');

    unmount();
  });

  it('routes How It Works in PublicLayout to /how-it-works and renders the aligned winter street + rules page', () => {
    const { unmount } = render(
      <MemoryRouter>
        <PublicLayout>
          <HowItWorksPage />
        </PublicLayout>
      </MemoryRouter>
    );

    const navHowItWorks = screen.getAllByRole('link', { name: 'How It Works' });
    expect(navHowItWorks.length).toBeGreaterThanOrEqual(1);
    navHowItWorks.forEach((link) => {
      expect(link).toHaveAttribute('href', '/how-it-works');
    });

    expect(screen.getByRole('heading', { name: 'How It Works' })).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /snowy christmas street illuminated by warm shopfronts/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /how to run secret santa without a single sulk/i })
    ).toBeInTheDocument();

    unmount();
  });
});
