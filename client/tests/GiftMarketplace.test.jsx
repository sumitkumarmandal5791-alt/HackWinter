import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import WishlistPanel from '../src/components/WishlistPanel';

describe('Add Amazon Link in WishlistPanel', () => {
  it('validates Amazon product URLs, auto-fills product title, adds to wishlist, and removes item', async () => {
    const onAddItem = vi.fn(async (item) => [{ ...item, itemId: 'wl-200' }]);
    const onRemoveItem = vi.fn(async () => []);

    render(
      <WishlistPanel
        initialItems={[]}
        eventCurrency="INR"
        onSave={vi.fn()}
        onAddItem={onAddItem}
        onRemoveItem={onRemoveItem}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: /add amazon link/i }));

    // Ensure removed Amazon Creators API / search notices never appear
    expect(screen.queryByText(/amazon creators api/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /search gifts/i })).not.toBeInTheDocument();

    // Non-Amazon URL rejected
    fireEvent.change(screen.getByLabelText(/amazon product url/i), {
      target: { value: 'https://example.com/item' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add amazon gift to wishlist/i }));
    expect(await screen.findByText(/enter a valid amazon product link/i)).toBeInTheDocument();

    // Valid Amazon URL auto-fills title and saves
    fireEvent.change(screen.getByLabelText(/amazon product url/i), {
      target: { value: 'https://www.amazon.in/Stainless-Steel-Travel-Mug/dp/B0MUG12345' },
    });
    fireEvent.change(screen.getByLabelText(/price \(inr, optional\)/i), {
      target: { value: '699' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add amazon gift to wishlist/i }));

    await waitFor(() => {
      expect(onAddItem).toHaveBeenCalledWith(
        expect.objectContaining({
          asin: 'B0MUG12345',
          title: 'Stainless Steel Travel Mug',
          url: 'https://www.amazon.in/Stainless-Steel-Travel-Mug/dp/B0MUG12345',
          price: 699,
          source: 'AMAZON_URL',
        })
      );
    });

    expect(
      await screen.findByText(/Added "Stainless Steel Travel Mug" to your private wishlist/i)
    ).toBeInTheDocument();

    // Switch back to My Wishlist tab and verify item + removal
    fireEvent.click(screen.getByRole('tab', { name: /my wishlist \(1\)/i }));
    expect(screen.getByText('Stainless Steel Travel Mug')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /buy on amazon/i })).toHaveAttribute(
      'href',
      'https://www.amazon.in/Stainless-Steel-Travel-Mug/dp/B0MUG12345'
    );

    fireEvent.click(screen.getByRole('button', { name: /remove stainless steel travel mug/i }));
    await waitFor(() => {
      expect(onRemoveItem).toHaveBeenCalledWith('wl-200');
    });
    expect(screen.getByText('Your wishlist is empty')).toBeInTheDocument();
  });
});
