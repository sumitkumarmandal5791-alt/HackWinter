import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import RevealCard from '../src/components/RevealCard';

describe('RevealCard', () => {
  const sampleMatch = {
    event: {
      eventId: 'ev-1',
      name: 'HackWinter Exchange',
      budget: 500,
      currency: 'INR',
    },
    recipient: {
      userId: 'u-priya',
      displayName: 'Priya Verma',
      city: 'Bengaluru',
      wishlist: [
        { title: 'Mechanical Pencil', note: '0.5mm', priceHint: 350 },
      ],
    },
  };

  it('hides recipient details by default and reveals them on click', () => {
    render(<RevealCard matchData={sampleMatch} loading={false} error="" />);

    expect(screen.queryByText('Priya Verma')).not.toBeInTheDocument();
    expect(screen.getByText(/sealed for privacy/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /tap to reveal/i }));

    expect(screen.getByText('Priya Verma')).toBeInTheDocument();
    expect(screen.getByText(/Bengaluru/)).toBeInTheDocument();
    expect(screen.getByText('Mechanical Pencil')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /hide match/i }));
    expect(screen.queryByText('Priya Verma')).not.toBeInTheDocument();
  });
});
