import { useEffect, useState } from 'react';
import { ExternalLink, Gift, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { Alert, Button, Card, CardDescription, CardHeader, CardTitle, EmptyState, Input } from './common';
import styles from './WishlistPanel.module.css';

function validateItem({ title, note, priceHint, url }) {
  const cleanTitle = title.trim();
  if (!cleanTitle) return { error: 'Please enter a gift title.' };

  const cleanUrl = url.trim();
  if (cleanUrl && !/^https?:\/\/.+/i.test(cleanUrl)) {
    return { error: 'Reference link must start with http:// or https://' };
  }

  let parsedPrice;
  if (String(priceHint).trim() !== '') {
    parsedPrice = Number(priceHint);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      return { error: 'Price hint must be a non-negative number.' };
    }
  }

  return {
    item: {
      title: cleanTitle,
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(parsedPrice !== undefined ? { priceHint: parsedPrice } : {}),
      ...(cleanUrl ? { url: cleanUrl } : {}),
    },
  };
}

/**
 * Private wishlist editor (Add, Edit, Remove) for the current participant only.
 */
export default function WishlistPanel({ initialItems = [], disabled = false, onSave }) {
  const [items, setItems] = useState(initialItems);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [priceHint, setPriceHint] = useState('');
  const [url, setUrl] = useState('');

  // Inline editing state
  const [editingIndex, setEditingIndex] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: '', note: '', priceHint: '', url: '' });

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

    if (items.length >= 20) {
      setError('You can add up to 20 wishlist items.');
      return;
    }

    const result = validateItem({ title, note, priceHint, url });
    if (result.error) {
      setError(result.error);
      return;
    }

    setItems((prev) => [...prev, result.item]);
    setTitle('');
    setNote('');
    setPriceHint('');
    setUrl('');
  }

  function startEdit(index) {
    const target = items[index];
    setError('');
    setSavedMsg('');
    setEditingIndex(index);
    setEditDraft({
      title: target.title || '',
      note: target.note || '',
      priceHint: target.priceHint !== undefined ? String(target.priceHint) : '',
      url: target.url || '',
    });
  }

  function handleSaveEdit(e) {
    e.preventDefault();
    setError('');
    const result = validateItem(editDraft);
    if (result.error) {
      setError(result.error);
      return;
    }
    setItems((prev) => prev.map((it, idx) => (idx === editingIndex ? result.item : it)));
    setEditingIndex(null);
  }

  function handleRemove(index) {
    setSavedMsg('');
    if (editingIndex === index) setEditingIndex(null);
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
    <Card as="section" aria-labelledby="wishlist-heading">
      <CardHeader>
        <div>
          <CardTitle id="wishlist-heading">My Private Wishlist</CardTitle>
          <CardDescription>
            Hidden from the organizer and other members. Visible only to your Secret Santa after the draw.
          </CardDescription>
        </div>
        {!disabled && (
          <Button onClick={handlePersist} loading={saving}>
            <Save size={15} aria-hidden="true" />
            Save Wishlist
          </Button>
        )}
      </CardHeader>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
        {error && <Alert tone="error">{error}</Alert>}
        {savedMsg && <Alert tone="success">{savedMsg}</Alert>}
      </div>

      {!disabled && (
        <form onSubmit={handleAddItem} className={styles.formBox}>
          <div className={styles.fullSpan}>
            <Input
              id="wl-title"
              label="Gift Idea *"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Pour-over coffee kettle"
              maxLength={120}
            />
          </div>

          <Input
            id="wl-price"
            label="Approx. Price (optional)"
            type="number"
            min="0"
            step="1"
            value={priceHint}
            onChange={(e) => setPriceHint(e.target.value)}
            placeholder="450"
          />

          <Input
            id="wl-url"
            label="Reference URL (optional)"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
          />

          <div className={styles.fullSpan}>
            <Input
              id="wl-note"
              label="Size / Color / Preference Note (optional)"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Matte black or medium size"
              maxLength={300}
            />
          </div>

          <div className={`${styles.fullSpan} ${styles.formActions}`}>
            <Button type="submit" variant="secondary">
              <Plus size={16} aria-hidden="true" />
              Add Item to List
            </Button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={Gift}
          title="Your wishlist is empty"
          description="Add gift ideas above and click Save Wishlist so your Secret Santa knows what you'd enjoy."
        />
      ) : (
        <ul className={styles.list}>
          {items.map((item, index) => (
            <li key={`${item.title}-${index}`} className={styles.item}>
              {editingIndex === index ? (
                <form onSubmit={handleSaveEdit} className={styles.editForm}>
                  <Input
                    id={`edit-title-${index}`}
                    label="Gift Title *"
                    value={editDraft.title}
                    onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
                  />
                  <div className={styles.editGrid}>
                    <Input
                      id={`edit-price-${index}`}
                      label="Approx. Price"
                      type="number"
                      min="0"
                      value={editDraft.priceHint}
                      onChange={(e) => setEditDraft((d) => ({ ...d, priceHint: e.target.value }))}
                    />
                    <Input
                      id={`edit-url-${index}`}
                      label="Reference URL"
                      type="url"
                      value={editDraft.url}
                      onChange={(e) => setEditDraft((d) => ({ ...d, url: e.target.value }))}
                    />
                  </div>
                  <Input
                    id={`edit-note-${index}`}
                    label="Note"
                    value={editDraft.note}
                    onChange={(e) => setEditDraft((d) => ({ ...d, note: e.target.value }))}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingIndex(null)}
                    >
                      <X size={14} aria-hidden="true" />
                      Cancel
                    </Button>
                    <Button type="submit" size="sm">
                      Update Item
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  <div>
                    <div className={styles.itemTitle}>{item.title}</div>
                    {item.note && <p className={styles.itemNote}>{item.note}</p>}
                    <div className={styles.itemMeta}>
                      {item.priceHint !== undefined && (
                        <span className={styles.priceTag}>~{item.priceHint}</span>
                      )}
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.extLink}
                        >
                          View link
                          <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>

                  {!disabled && (
                    <div className={styles.itemActions}>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${item.title}`}
                        onClick={() => startEdit(index)}
                      >
                        <Pencil size={14} aria-hidden="true" />
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => handleRemove(index)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </Button>
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
