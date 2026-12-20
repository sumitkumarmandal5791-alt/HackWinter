import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { GiftIdeasSection } from '../src/components/gifts';
import { GIFT_CATALOGUE, getGiftsByCategory, filterGifts } from '../src/services/gifts';

describe('Milestone 5: Gift Ideas Catalogue', () => {
  it('provides verified gift recommendations with product images and Amazon URLs', () => {
    expect(GIFT_CATALOGUE).toHaveLength(10);
    expect(getGiftsByCategory('For Her')).toHaveLength(4);
    expect(getGiftsByCategory('For Him')).toHaveLength(3);
    expect(getGiftsByCategory('For Kids')).toHaveLength(3);
    expect(getGiftsByCategory('ALL')).toHaveLength(10);
    expect(filterGifts({ query: 'Kids' })).toHaveLength(3);

    GIFT_CATALOGUE.forEach((item) => {
      expect(item.imageUrl).toMatch(/^https:\/\/images\.unsplash\.com\//);
      expect(item.productUrl).toMatch(/^https:\/\/www\.amazon\.in\/s\?k=/);
    });
  });

  it('renders product images, filters across categories and search bar, and links to Amazon in new tabs', () => {
    render(<GiftIdeasSection />);

    expect(screen.getByRole('heading', { name: 'Gift Ideas' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(10);
    expect(screen.getAllByRole('img')).toHaveLength(10);

    fireEvent.click(screen.getByRole('tab', { name: 'For Her' }));
    expect(screen.getAllByRole('article')).toHaveLength(4);
    expect(screen.getByText('Soy Wax Scented Candle')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'For Him' }));
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByText('RFID Blocking Leather Wallet')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'For Kids' }));
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByText('Kids Building Blocks')).toBeInTheDocument();

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(3);
    expect(screen.queryByText(/view on amazon/i)).not.toBeInTheDocument();
    links.forEach((link) => {
      expect(link.getAttribute('href')).toMatch(/^https:\/\/www\.amazon\.in\/s\?k=/);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    // Search across all categories
    fireEvent.click(screen.getByRole('tab', { name: 'All' }));
    const searchInput = screen.getByRole('searchbox', {
      name: /search gift products by name or category/i,
    });
    fireEvent.change(searchInput, { target: { value: 'Coffee' } });
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.getByText('Ceramic Coffee Mug')).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'nonexistent-item-xyz' } });
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /show all gift ideas/i }));
    expect(screen.getAllByRole('article')).toHaveLength(10);
  });
});
