import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import RevealCard from '../src/components/RevealCard';

describe('RevealCard', () => {
  const sampleMatch = {
    event: {
      eventId: 'ev-1',
      name: 'HackWinter Exchange',
      budget: 500,
      currency: 'INR',
      exchangeDate: '2026-12-25T12:00:00.000Z',
    },
    recipient: {
      userId: 'u-priya',
      displayName: 'Priya Verma',
      city: 'Bengaluru',
      address: '42 Maple St, Indiranagar, PIN 560038',
      wishlist: [{ title: 'Mechanical Pencil', note: '0.5mm', priceHint: 350 }],
    },
  };

  beforeEach(() => {
    localStorage.clear();
  });

  it('does not render recipient details in DOM until revealed, supports shopping checklist & gift ideas', () => {
    render(<RevealCard matchData={sampleMatch} loading={false} error="" />);

    expect(screen.queryByText('Priya Verma')).not.toBeInTheDocument();
    expect(screen.queryByText('Mechanical Pencil')).not.toBeInTheDocument();
    expect(screen.getByText(/sealed for privacy/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /tap to reveal/i }));

    expect(screen.getByText('Priya Verma')).toBeInTheDocument();
    expect(screen.getByText('42 Maple St, Indiranagar, PIN 560038')).toBeInTheDocument();
    expect(screen.getAllByText('Bengaluru').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /copy address/i })).toBeInTheDocument();
    expect(screen.getByText('Mechanical Pencil')).toBeInTheDocument();

    // Toggle private shopping checklist
    const checkBtn = screen.getByRole('button', { name: /mark mechanical pencil/i });
    expect(checkBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(checkBtn);
    expect(checkBtn).toHaveAttribute('aria-pressed', 'true');

    // Need Inspiration section has been removed cleanly
    expect(screen.queryByRole('button', { name: /need inspiration/i })).not.toBeInTheDocument();
    expect(screen.queryByText('Books & Stationery')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /hide match/i }));
    expect(screen.queryByText('Priya Verma')).not.toBeInTheDocument();
  });
});
