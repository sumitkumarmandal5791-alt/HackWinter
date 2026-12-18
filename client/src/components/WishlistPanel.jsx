import { useEffect, useState } from 'react';

/**
 * Private wishlist editor for the current participant only.
 */
export default function WishlistPanel({ initialItems = [], disabled = false, onSave }) {
  const [items, setItems] = useState(initialItems);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [priceHint, setPriceHint] = useState('');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  function handleAddItem(e) {
    e.preventDefault();
    setError('');
    setSavedMsg('');

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Please enter a gift title.');
      return;
    }
    if (items.length >= 20) {
      setError('You can add up to 20 wishlist items.');
      return;
    }

    const cleanUrl = url.trim();
    if (cleanUrl && !/^https?:\/\/.+/i.test(cleanUrl)) {
      setError('Reference link must start with http:// or https://');
      return;
    }

    let parsedPrice;
    if (priceHint.trim() !== '') {
      parsedPrice = Number(priceHint);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        setError('Price hint must be a non-negative number.');
        return;
      }
    }

    const nextItem = {
      title: cleanTitle,
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(parsedPrice !== undefined ? { priceHint: parsedPrice } : {}),
      ...(cleanUrl ? { url: cleanUrl } : {}),
    };

    setItems((prev) => [...prev, nextItem]);
    setTitle('');
    setNote('');
    setPriceHint('');
    setUrl('');
  }

  function handleRemove(index) {
    setSavedMsg('');
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function handlePersist() {
    setError('');
    setSavedMsg('');
    setSaving(true);
    try {
      await onSave(items);
      setSavedMsg('Wishlist saved privately. Only your assigned Secret Santa can see it after the draw.');
    } catch (err) {
      setError(err.message || 'Failed to save wishlist.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="wishlist-heading" className="rounded-xl border border-stone-200 bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="wishlist-heading" className="text-lg font-bold text-stone-900">
            My Private Wishlist
          </h2>
          <p className="text-sm text-stone-600">
            Hidden from other participants and the organizer. Revealed only to your Secret Santa after the draw.
          </p>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={handlePersist}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Wishlist'}
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {savedMsg && (
        <div role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800">
          {savedMsg}
        </div>
      )}

      {!disabled && (
        <form onSubmit={handleAddItem} className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-stone-50 p-4 rounded-lg border border-stone-200">
          <div className="sm:col-span-2">
            <label htmlFor="wl-title" className="block text-xs font-semibold text-stone-700 mb-1">
              Gift Idea *
            </label>
            <input
              id="wl-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Pour-over coffee kettle"
              maxLength={120}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>

          <div>
            <label htmlFor="wl-price" className="block text-xs font-semibold text-stone-700 mb-1">
              Approx. Price (optional)
            </label>
            <input
              id="wl-price"
              type="number"
              min="0"
              step="1"
              value={priceHint}
              onChange={(e) => setPriceHint(e.target.value)}
              placeholder="450"
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>

          <div>
            <label htmlFor="wl-url" className="block text-xs font-semibold text-stone-700 mb-1">
              Reference URL (optional)
            </label>
            <input
              id="wl-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="wl-note" className="block text-xs font-semibold text-stone-700 mb-1">
              Size / Color / Preference Note (optional)
            </label>
            <input
              id="wl-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Matte black or medium size"
              maxLength={300}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 cursor-pointer"
            >
              + Add Item to List
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-stone-500 text-center py-4">
          Your wishlist is empty. Add items above and click &ldquo;Save Wishlist&rdquo;.
        </p>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200">
          {items.map((item, index) => (
            <li key={`${item.title}-${index}`} className="p-3.5 flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-stone-900">{item.title}</p>
                {item.note && <p className="text-xs text-stone-600 mt-0.5">{item.note}</p>}
                <div className="flex items-center gap-3 mt-1 text-xs text-stone-500">
                  {item.priceHint !== undefined && <span>~{item.priceHint}</span>}
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-red-700 hover:underline"
                    >
                      Link
                    </a>
                  )}
                </div>
              </div>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  aria-label={`Remove ${item.title}`}
                  className="text-xs font-medium text-red-700 hover:text-red-900 px-2 py-1 rounded hover:bg-red-50 cursor-pointer"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
