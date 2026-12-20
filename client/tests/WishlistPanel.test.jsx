import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import WishlistPanel from '../src/components/WishlistPanel';

describe('WishlistPanel', () => {
  it('validates item input, adds items, edits inline, and calls onSave', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<WishlistPanel initialItems={[]} onSave={onSave} />);

    // Empty title rejected
    fireEvent.click(screen.getByRole('button', { name: /add item/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/enter a gift title/i);

    // Add valid item
    fireEvent.change(screen.getByLabelText(/gift idea/i), {
      target: { value: 'Ceramic Mug' },
    });
    fireEvent.change(screen.getByLabelText(/approx\. price/i), {
      target: { value: '300' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add item/i }));

    expect(screen.getByText('Ceramic Mug')).toBeInTheDocument();

    // Edit inline
    fireEvent.click(screen.getByRole('button', { name: /edit ceramic mug/i }));
    fireEvent.change(screen.getByLabelText(/gift title/i), {
      target: { value: 'Stoneware Mug' },
    });
    fireEvent.click(screen.getByRole('button', { name: /update item/i }));
    expect(screen.getByText('Stoneware Mug')).toBeInTheDocument();

    // Save wishlist
    fireEvent.click(screen.getByRole('button', { name: /save wishlist/i }));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith([{ title: 'Stoneware Mug', priceHint: 300 }]);
    });
  });

  it('blocks manual items and cumulative wishlist totals exceeding eventBudget', () => {
    render(<WishlistPanel initialItems={[]} eventBudget={500} eventCurrency="INR" onSave={vi.fn()} />);

    expect(screen.getByText(/Event budget:/i)).toBeInTheDocument();

    // Reject single manual item > 500
    fireEvent.change(screen.getByLabelText(/gift idea/i), {
      target: { value: 'Expensive Speaker' },
    });
    fireEvent.change(screen.getByLabelText(/approx\. price/i), {
      target: { value: '650' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add item/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/exceed the event budget/i);
    expect(screen.queryByText('Expensive Speaker')).not.toBeInTheDocument();

    // Add valid item of 300
    fireEvent.change(screen.getByLabelText(/gift idea/i), {
      target: { value: 'Notebook' },
    });
    fireEvent.change(screen.getByLabelText(/approx\. price/i), {
      target: { value: '300' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add item/i }));
    expect(screen.getByText('Notebook')).toBeInTheDocument();

    // Reject 2nd item of 300 (total 600 > 500)
    fireEvent.change(screen.getByLabelText(/gift idea/i), {
      target: { value: 'Coffee Pack' },
    });
    fireEvent.change(screen.getByLabelText(/approx\. price/i), {
      target: { value: '300' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add item/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/exceeds the event budget/i);
    expect(screen.queryByText('Coffee Pack')).not.toBeInTheDocument();
  });
});
