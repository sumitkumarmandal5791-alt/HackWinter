import { useEffect, useState } from 'react';
import {
  Compass,
  ExternalLink,
  Gift,
  Pencil,
  Plus,
  Save,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import {
  Alert,
  Badge,
  Button,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  TicketCard,
} from './common';
import cardWishlistImg from '../assets/illustrations/card-wishlist.webp';
import GiftMarketplacePanel from './wishlist/GiftMarketplacePanel';
import styles from './WishlistPanel.module.css';

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

function getItemPrice(item) {
  const raw = item?.price !== undefined ? item.price : item?.priceHint;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? roundMoney(num) : 0;
}

function validateItem(
  { title, note, priceHint, url },
  existingMeta = null,
  { budgetLimit, currency = 'INR', otherItemsTotal = 0 } = {}
) {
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
    parsedPrice = roundMoney(parsedPrice);
    if (Number.isFinite(budgetLimit) && budgetLimit > 0) {
      const nextTotal = roundMoney(otherItemsTotal + parsedPrice);
      if (parsedPrice > budgetLimit) {
        return {
          error: `Price cannot exceed the event budget of ${formatCurrency(budgetLimit, currency)}.`,
        };
      }
      if (nextTotal > budgetLimit) {
        return {
          error: `Wishlist total (${formatCurrency(nextTotal, currency)}) exceeds the event budget of ${formatCurrency(budgetLimit, currency)}.`,
        };
      }
    }
  }

  const base = existingMeta ? { ...existingMeta } : {};
  const item = {
    ...base,
    title: cleanTitle,
    ...(note.trim() ? { note: note.trim() } : {}),
    ...(parsedPrice !== undefined ? { priceHint: parsedPrice } : {}),
    ...(cleanUrl ? { url: cleanUrl } : {}),
  };

  if (parsedPrice !== undefined && item.price !== undefined) {
    item.price = parsedPrice;
  }
  if (!note.trim()) delete item.note;
  if (parsedPrice === undefined) {
    delete item.priceHint;
    delete item.price;
  }
  if (!cleanUrl) delete item.url;

  return { item };
}

/**
 * Private wishlist editor (Add, Edit, Remove) + Explore Gifts marketplace tab
 * for the current participant only.
 */
export default function WishlistPanel({
  initialItems = [],
  initialTab = 'wishlist',
  eventBudget,
  eventCurrency = 'INR',
  disabled = false,
  onSave,
  onAddItem,
  onRemoveItem,
}) {
  const [activeTab, setActiveTab] = useState(initialTab === 'explore' ? 'explore' : 'wishlist');
  const [items, setItems] = useState(initialItems);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [priceHint, setPriceHint] = useState('');
  const [url, setUrl] = useState('');

  // Inline editing state
  const [editingIndex, setEditingIndex] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: '', note: '', priceHint: '', url: '' });

  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState('');
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  const parsedBudget = Number(eventBudget);
  const hasBudgetLimit = Number.isFinite(parsedBudget) && parsedBudget > 0;
  const totalUsed = roundMoney(items.reduce((sum, item) => sum + getItemPrice(item), 0));
  const remainingBudget = hasBudgetLimit ? roundMoney(Math.max(0, parsedBudget - totalUsed)) : null;

  function handleAddManualItem(e) {
    e.preventDefault();
    setError('');
    setSavedMsg('');

    if (items.length >= 20) {
      setError('You can add up to 20 wishlist items.');
      return;
    }

    const result = validateItem({ title, note, priceHint, url }, null, {
      budgetLimit: hasBudgetLimit ? parsedBudget : undefined,
      currency: eventCurrency,
      otherItemsTotal: totalUsed,
    });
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
      priceHint:
        target.priceHint !== undefined
          ? String(target.priceHint)
          : target.price !== undefined
            ? String(target.price)
            : '',
      url: target.url || '',
    });
  }

  function handleSaveEdit(e) {
    e.preventDefault();
    setError('');
    const currentItem = items[editingIndex];
    const otherTotal = items.reduce(
      (sum, it, idx) => (idx === editingIndex ? sum : sum + getItemPrice(it)),
      0
    );
    const result = validateItem(editDraft, currentItem, {
      budgetLimit: hasBudgetLimit ? parsedBudget : undefined,
      currency: eventCurrency,
      otherItemsTotal: otherTotal,
    });
    if (result.error) {
      setError(result.error);
      return;
    }
    setItems((prev) => prev.map((it, idx) => (idx === editingIndex ? result.item : it)));
    setEditingIndex(null);
  }

  async function handleRemove(index) {
    setError('');
    setSavedMsg('');
    if (editingIndex === index) setEditingIndex(null);
    const target = items[index];

    if (onRemoveItem && target?.itemId) {
      setRemovingId(target.itemId);
      try {
        const updatedItems = await onRemoveItem(target.itemId);
        if (Array.isArray(updatedItems)) {
          setItems(updatedItems);
        } else {
          setItems((prev) => prev.filter((_, i) => i !== index));
        }
        setSavedMsg('Removed item from your private wishlist.');
      } catch (err) {
        setError(err.message || 'Could not remove wishlist item.');
      } finally {
        setRemovingId('');
      }
      return;
    }

    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleAddMarketplaceItem(newItem) {
    if (onAddItem) {
      const updatedItems = await onAddItem(newItem);
      if (Array.isArray(updatedItems)) {
        setItems(updatedItems);
      } else {
        setItems((prev) => [...prev, newItem]);
      }
      return;
    }
    setItems((prev) => [...prev, newItem]);
  }

  async function handlePersist() {
    setError('');
    setSavedMsg('');
    if (hasBudgetLimit && totalUsed > parsedBudget) {
      setError(
        `Wishlist total (${formatCurrency(totalUsed, eventCurrency)}) exceeds the event budget of ${formatCurrency(parsedBudget, eventCurrency)}. Remove or adjust items before saving.`
      );
      return;
    }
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
    <TicketCard
      as="section"
      aria-labelledby="wishlist-heading"
      illustration={cardWishlistImg}
      stubTone="cream"
      stubLabel="WISHLIST"
      stubSize="md"
    >
      <CardHeader>
        <div>
          <CardTitle id="wishlist-heading">My Private Wishlist</CardTitle>
          <CardDescription>
            Hidden from the organizer and other members. Visible only to your Secret Santa after the draw.
          </CardDescription>
        </div>
        {!disabled && activeTab === 'wishlist' && (
          <Button onClick={handlePersist} loading={saving}>
            <Save size={15} aria-hidden="true" />
            Save Wishlist
          </Button>
        )}
      </CardHeader>

      <div className={styles.tabBar} role="tablist" aria-label="Wishlist workspace tabs">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'wishlist'}
          onClick={() => setActiveTab('wishlist')}
          className={`${styles.tabBtn} ${activeTab === 'wishlist' ? styles.tabBtnActive : ''}`}
        >
          <ShoppingBag size={14} aria-hidden="true" />
          <span>My Wishlist ({items.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'explore'}
          onClick={() => setActiveTab('explore')}
          className={`${styles.tabBtn} ${activeTab === 'explore' ? styles.tabBtnActive : ''}`}
        >
          <Compass size={14} aria-hidden="true" />
          <span>Add Amazon Link</span>
        </button>
      </div>

      {hasBudgetLimit && (
        <div className={styles.budgetBar} role="status">
          <span>
            Event budget: <strong>{formatCurrency(parsedBudget, eventCurrency)}</strong>
          </span>
          <span>
            Used: <strong>{formatCurrency(totalUsed, eventCurrency)}</strong> · Remaining:{' '}
            <strong>{formatCurrency(remainingBudget, eventCurrency)}</strong>
          </span>
        </div>
      )}

      {activeTab === 'explore' ? (
        <GiftMarketplacePanel
          existingItems={items}
          eventBudget={eventBudget}
          eventCurrency={eventCurrency}
          disabled={disabled}
          onAddItem={handleAddMarketplaceItem}
        />
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
            {error && <Alert tone="error">{error}</Alert>}
            {savedMsg && <Alert tone="success">{savedMsg}</Alert>}
          </div>

          {!disabled && (
            <form onSubmit={handleAddManualItem} className={styles.formBox} noValidate>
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
                max={hasBudgetLimit ? parsedBudget : undefined}
                step="1"
                value={priceHint}
                onChange={(e) => setPriceHint(e.target.value)}
                placeholder={hasBudgetLimit ? `Max ${parsedBudget}` : '450'}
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
              description="Add gift ideas above or paste an Amazon product link directly."
              action={
                !disabled ? (
                  <Button variant="secondary" onClick={() => setActiveTab('explore')}>
                    <Compass size={15} aria-hidden="true" />
                    Add Amazon Link
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul className={styles.list}>
              {items.map((item, index) => {
                const isAmazonLink =
                  item.source === 'AMAZON_CREATORS' ||
                  item.source === 'AMAZON_URL' ||
                  (item.url && /amazon\./i.test(item.url));
                const priceLabel =
                  item.priceDisplay ||
                  (item.price !== undefined
                    ? formatCurrency(item.price, item.currency || eventCurrency)
                    : item.priceHint !== undefined
                      ? `~${item.priceHint}`
                      : null);

                return (
                  <li key={`${item.itemId || item.title}-${index}`} className={styles.item}>
                    {editingIndex === index ? (
                      <form onSubmit={handleSaveEdit} className={styles.editForm} noValidate>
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
                            max={hasBudgetLimit ? parsedBudget : undefined}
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
                        <div className={styles.itemLead}>
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className={styles.itemThumb}
                              loading="lazy"
                            />
                          )}
                          <div>
                            <div className={styles.itemTitleRow}>
                              <span className={styles.itemTitle}>{item.title}</span>
                              {item.category && <Badge tone="sage">{item.category}</Badge>}
                            </div>
                            {item.note && <p className={styles.itemNote}>{item.note}</p>}
                            <div className={styles.itemMeta}>
                              {priceLabel && <span className={styles.priceTag}>{priceLabel}</span>}
                              {item.rating !== undefined && (
                                <span className={styles.ratingTag}>
                                  <Star size={12} aria-hidden="true" />
                                  {Number(item.rating).toFixed(1)}
                                </span>
                              )}
                              {item.url && (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={styles.extLink}
                                >
                                  {isAmazonLink ? 'Buy on Amazon' : 'View link'}
                                  <ExternalLink size={12} aria-hidden="true" />
                                </a>
                              )}
                            </div>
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
                              loading={Boolean(item.itemId && removingId === item.itemId)}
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
                );
              })}
            </ul>
          )}
        </>
      )}
    </TicketCard>
  );
}
