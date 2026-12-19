import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import WishlistPanel from '../src/components/WishlistPanel';

const mockApi = vi.hoisted(() => ({
  searchProducts: vi.fn(),
}));

vi.mock('../src/api/apiClient', () => ({
  api: mockApi,
}));

describe('Gift Marketplace in WishlistPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('searches products by keyword, category, and price range, views product details, adds to wishlist, and removes item', async () => {
    mockApi.searchProducts.mockResolvedValue({
      configured: true,
      available: true,
      fallbackEnabled: false,
      products: [
        {
          asin: 'B0ELEC1234',
          title: 'Noise-Canceling Wireless Headphones',
          imageUrl: 'https://m.media-amazon.com/images/I/sample.jpg',
          price: 1299,
          currency: 'INR',
          priceDisplay: '₹1,299',
          rating: 4.6,
          ratingCount: 240,
          category: 'ELECTRONICS',
          description: 'Lightweight over-ear wireless headphones.',
          productUrl: 'https://www.amazon.in/dp/B0ELEC1234',
        },
      ],
    });

    const onAddItem = vi.fn(async (item) => [{ ...item, itemId: 'wl-100' }]);
    const onRemoveItem = vi.fn(async () => []);

    render(
      <WishlistPanel
        initialItems={[]}
        eventBudget={1500}
        eventCurrency="INR"
        onSave={vi.fn()}
        onAddItem={onAddItem}
        onRemoveItem={onRemoveItem}
      />
    );

    // Switch to Explore Gifts tab
    fireEvent.click(screen.getByRole('tab', { name: /explore gifts/i }));

    // Initial search loads product card
    expect(await screen.findByText('Noise-Canceling Wireless Headphones')).toBeInTheDocument();
    expect(screen.getByText('₹1,299')).toBeInTheDocument();
    expect(screen.getByText('4.6')).toBeInTheDocument();

    const amazonLink = screen.getByRole('link', { name: /buy on amazon/i });
    expect(amazonLink).toHaveAttribute('href', 'https://www.amazon.in/dp/B0ELEC1234');
    expect(amazonLink).toHaveAttribute('target', '_blank');

    // Filter by Electronics + keyword + price range
    fireEvent.change(screen.getByLabelText(/search gift products/i), {
      target: { value: 'headphones' },
    });
    fireEvent.change(screen.getByLabelText(/minimum price/i), { target: { value: '500' } });
    fireEvent.change(screen.getByLabelText(/maximum price/i), { target: { value: '1500' } });
    fireEvent.click(screen.getByRole('button', { name: 'Electronics' }));

    await waitFor(() => {
      expect(mockApi.searchProducts).toHaveBeenLastCalledWith({
        q: 'headphones',
        category: 'ELECTRONICS',
        minPrice: '500',
        maxPrice: '1500',
      });
    });

    // View Product opens modal with details
    fireEvent.click(screen.getByRole('button', { name: /view product/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Lightweight over-ear wireless headphones.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /close dialog/i }));

    // Add to Wishlist confirms visually and displays inside My Wishlist tab
    fireEvent.click(screen.getAllByRole('button', { name: /add to wishlist/i })[0]);
    await waitFor(() => {
      expect(onAddItem).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByText(/Added "Noise-Canceling Wireless Headphones" to your private wishlist/i)
    ).toBeInTheDocument();

    // Switch back to My Wishlist tab and verify product & deletion
    fireEvent.click(screen.getByRole('tab', { name: /my wishlist \(1\)/i }));
    expect(screen.getByText('Noise-Canceling Wireless Headphones')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /buy on amazon/i })).toHaveAttribute(
      'href',
      'https://www.amazon.in/dp/B0ELEC1234'
    );

    fireEvent.click(screen.getByRole('button', { name: /remove noise-canceling wireless headphones/i }));
    await waitFor(() => {
      expect(onRemoveItem).toHaveBeenCalledWith('wl-100');
    });
    expect(screen.getByText('Your wishlist is empty')).toBeInTheDocument();
  });

  it('provides manual Amazon URL fallback when Amazon Creators API is unavailable', async () => {
    mockApi.searchProducts.mockResolvedValue({
      configured: false,
      available: false,
      fallbackEnabled: true,
      message: 'Amazon Creators API credentials are not configured on the backend.',
      products: [],
    });

    const onAddItem = vi.fn(async (item) => [{ ...item, itemId: 'wl-200' }]);

    render(
      <WishlistPanel
        initialItems={[]}
        eventCurrency="INR"
        onSave={vi.fn()}
        onAddItem={onAddItem}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: /explore gifts/i }));

    expect(
      await screen.findByText(/Amazon Creators API credentials are not configured/i)
    ).toBeInTheDocument();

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
  });
});
