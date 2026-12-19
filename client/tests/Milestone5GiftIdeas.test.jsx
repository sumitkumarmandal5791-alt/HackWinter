import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { GiftIdeasSection } from '../src/components/gifts';
import { GIFT_CATALOGUE, getGiftsByCategory } from '../src/services/gifts';

describe('Milestone 5: Gift Ideas Catalogue', () => {
  it('provides exactly 5 recommendations per category and 15 total', () => {
    expect(GIFT_CATALOGUE).toHaveLength(15);
    expect(getGiftsByCategory('FOR_HER')).toHaveLength(5);
    expect(getGiftsByCategory('FOR_HIM')).toHaveLength(5);
    expect(getGiftsByCategory('FOR_KIDS')).toHaveLength(5);
    expect(getGiftsByCategory('ALL')).toHaveLength(15);
  });

  it('filters Gift Ideas across All, For Her, For Him, and For Kids tabs with external Amazon links', () => {
    render(<GiftIdeasSection />);

    expect(screen.getByRole('heading', { name: 'Gift Ideas' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(15);

    fireEvent.click(screen.getByRole('tab', { name: 'For Her' }));
    expect(screen.getAllByRole('article')).toHaveLength(5);
    expect(screen.getByText('Soy Wax Scented Candle Set')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'For Him' }));
    expect(screen.getAllByRole('article')).toHaveLength(5);
    expect(screen.getByText('RFID-Blocking Leather Wallet')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'For Kids' }));
    expect(screen.getAllByRole('article')).toHaveLength(5);
    expect(screen.getByText('Classic Creative Brick Box')).toBeInTheDocument();

    const links = screen.getAllByRole('link', { name: /view on amazon/i });
    expect(links).toHaveLength(5);
    links.forEach((link) => {
      expect(link.getAttribute('href')).toMatch(/^https:\/\/www\.amazon\.in\/s\?k=/);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });
  });
});
