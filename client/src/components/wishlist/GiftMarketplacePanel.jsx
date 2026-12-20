import { useState } from 'react';
import { Link2, Plus } from 'lucide-react';
import { Alert, Button, Input } from '../common';
import styles from './GiftMarketplacePanel.module.css';

export const MARKETPLACE_CATEGORIES = [
  { id: 'ALL', label: 'All' },
  { id: 'ELECTRONICS', label: 'Electronics' },
  { id: 'FASHION', label: 'Fashion' },
  { id: 'BOOKS', label: 'Books' },
  { id: 'ACCESSORIES', label: 'Accessories' },
  { id: 'HOME_LIFESTYLE', label: 'Home and Lifestyle' },
];

export function extractAmazonUrlDetails(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { valid: false };
  const amazonHostMatch = /^https?:\/\/([a-z0-9-]+\.)?amazon\.[a-z.]+\/.+/i.test(trimmed);
  if (!amazonHostMatch) {
    return {
      valid: false,
      error: 'Enter a valid Amazon product link starting with https://www.amazon...',
    };
  }
  const asinMatch = trimmed.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
  const asin = asinMatch ? asinMatch[1].toUpperCase() : undefined;

  let titleHint = '';
  const slugMatch = trimmed.match(/amazon\.[a-z.]+\/([^/]+)\/dp\//i);
  if (slugMatch && slugMatch[1] && !/^dp$/i.test(slugMatch[1])) {
    titleHint = decodeURIComponent(slugMatch[1]).replace(/[-_+]+/g, ' ').trim();
  }

  return { valid: true, url: trimmed, asin, titleHint };
}

export default function GiftMarketplacePanel({
  existingItems = [],
  eventBudget,
  eventCurrency = 'INR',
  disabled = false,
  onAddItem,
}) {
  const [amazonUrl, setAmazonUrl] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('ELECTRONICS');
  const [price, setPrice] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleUrlChange(val) {
    setAmazonUrl(val);
    setFormError('');
    const parsed = extractAmazonUrlDetails(val);
    if (parsed.valid && parsed.titleHint && !title.trim()) {
      setTitle(parsed.titleHint.slice(0, 120));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (disabled) return;
    setFormError('');
    setFeedbackMsg('');

    const parsed = extractAmazonUrlDetails(amazonUrl);
    if (!parsed.valid) {
      setFormError(parsed.error || 'Please paste a valid Amazon product URL.');
      return;
    }

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('Enter a product name for this Amazon link.');
      return;
    }

    const alreadyAdded = existingItems.some(
      (item) =>
        (parsed.asin && item.asin === parsed.asin) ||
        (parsed.url && item.url === parsed.url)
    );
    if (alreadyAdded) {
      setFormError('This Amazon product is already in your wishlist.');
      return;
    }

    let parsedPrice;
    const budgetNum = Number(eventBudget);
    const hasBudgetLimit = Number.isFinite(budgetNum) && budgetNum > 0;
    const existingTotal = existingItems.reduce((sum, item) => {
      const p = Number(item?.price !== undefined ? item.price : item?.priceHint);
      return sum + (Number.isFinite(p) && p > 0 ? p : 0);
    }, 0);

    if (price.trim() !== '') {
      parsedPrice = Number(price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        setFormError('Enter a valid non-negative price.');
        return;
      }
      if (hasBudgetLimit) {
        if (parsedPrice > budgetNum) {
          setFormError(`Price cannot exceed the event budget of ${eventCurrency} ${budgetNum}.`);
          return;
        }
        if (existingTotal + parsedPrice > budgetNum) {
          setFormError(
            `Total wishlist value (${eventCurrency} ${existingTotal + parsedPrice}) exceeds the event budget of ${eventCurrency} ${budgetNum}.`
          );
          return;
        }
      }
    }

    const catObj = MARKETPLACE_CATEGORIES.find((c) => c.id === category);
    setSubmitting(true);
    try {
      await onAddItem({
        title: cleanTitle,
        url: parsed.url,
        ...(parsed.asin ? { asin: parsed.asin } : {}),
        ...(parsedPrice !== undefined
          ? { price: parsedPrice, priceHint: parsedPrice, currency: eventCurrency }
          : {}),
        ...(catObj ? { category: catObj.label } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
        source: 'AMAZON_URL',
      });

      setFeedbackMsg(`Added "${cleanTitle}" to your private wishlist.`);
      setAmazonUrl('');
      setTitle('');
      setPrice('');
      setNote('');
    } catch (err) {
      setFormError(err.message || 'Could not add this Amazon gift.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.wrap}>
      {feedbackMsg && (
        <Alert tone="success">
          <div className={styles.feedbackRow}>
            <span>{feedbackMsg}</span>
          </div>
        </Alert>
      )}

      {!disabled && (
        <section className={styles.fallbackBox} aria-labelledby="amazon-url-fallback-heading">
          <div className={styles.fallbackHeader}>
            <div className={styles.fallbackTitleRow}>
              <Link2 size={17} className={styles.fallbackIcon} aria-hidden="true" />
              <h3 id="amazon-url-fallback-heading" className={styles.fallbackTitle}>
                Add Gift by Amazon Link
              </h3>
            </div>
          </div>

          <form onSubmit={handleSubmit} className={styles.fallbackForm} noValidate>
            {formError && <Alert tone="error">{formError}</Alert>}

            <div className={styles.fallbackGrid}>
              <div className={styles.fullSpan}>
                <Input
                  id="mk-fallback-url"
                  label="Amazon Product URL *"
                  type="url"
                  value={amazonUrl}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  placeholder="https://www.amazon.in/dp/B0..."
                />
              </div>

              <Input
                id="mk-fallback-title"
                label="Product Name *"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Insulated Stainless Travel Mug"
                maxLength={200}
              />

              <div className={styles.selectField}>
                <label htmlFor="mk-fallback-category" className={styles.selectLabel}>
                  Category
                </label>
                <select
                  id="mk-fallback-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={styles.selectInput}
                >
                  {MARKETPLACE_CATEGORIES.filter((c) => c.id !== 'ALL').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                id="mk-fallback-price"
                label={`Price (${eventCurrency}, optional)`}
                type="number"
                min="0"
                max={Number.isFinite(Number(eventBudget)) && Number(eventBudget) > 0 ? Number(eventBudget) : undefined}
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={
                  Number.isFinite(Number(eventBudget)) && Number(eventBudget) > 0
                    ? `Max ${eventBudget}`
                    : '799'
                }
              />

              <Input
                id="mk-fallback-note"
                label="Color / Size / Note (optional)"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional preference"
                maxLength={300}
              />
            </div>

            <div className={styles.fallbackActions}>
              <Button type="submit" loading={submitting}>
                <Plus size={15} aria-hidden="true" />
                Add Amazon Gift to Wishlist
              </Button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
