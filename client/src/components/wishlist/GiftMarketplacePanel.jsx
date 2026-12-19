import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ExternalLink,
  Eye,
  Link2,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import { api } from '../../api/apiClient';
import { formatCurrency } from '../../utils/formatters';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  SkeletonCard,
} from '../common';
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
    return { valid: false, error: 'Enter a valid Amazon product link starting with https://www.amazon...' };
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
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [apiInfo, setApiInfo] = useState({ available: true, fallbackEnabled: true, message: '' });

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [addingKey, setAddingKey] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Manual Amazon product URL fallback state
  const [fallbackUrl, setFallbackUrl] = useState('');
  const [fallbackTitle, setFallbackTitle] = useState('');
  const [fallbackCategory, setFallbackCategory] = useState('ELECTRONICS');
  const [fallbackPrice, setFallbackPrice] = useState('');
  const [fallbackNote, setFallbackNote] = useState('');
  const [fallbackError, setFallbackError] = useState('');
  const [submittingFallback, setSubmittingFallback] = useState(false);

  const runSearch = useCallback(
    async (overrides = {}) => {
      const targetQ = overrides.q !== undefined ? overrides.q : query;
      const targetCat = overrides.category !== undefined ? overrides.category : category;
      const targetMin = overrides.minPrice !== undefined ? overrides.minPrice : minPrice;
      const targetMax = overrides.maxPrice !== undefined ? overrides.maxPrice : maxPrice;

      if (targetMin !== '' && Number(targetMin) < 0) {
        setError('Minimum price cannot be negative.');
        return;
      }
      if (targetMax !== '' && Number(targetMax) < 0) {
        setError('Maximum price cannot be negative.');
        return;
      }
      if (targetMin !== '' && targetMax !== '' && Number(targetMax) < Number(targetMin)) {
        setError('Maximum price must be greater than or equal to minimum price.');
        return;
      }

      setLoading(true);
      setError('');
      try {
        const res = await api.searchProducts({
          q: targetQ.trim(),
          category: targetCat,
          minPrice: targetMin,
          maxPrice: targetMax,
        });
        setProducts(res?.products || []);
        setApiInfo({
          available: Boolean(res?.available),
          fallbackEnabled: res?.fallbackEnabled !== false,
          message: res?.message || '',
        });
      } catch (err) {
        setProducts([]);
        setError(err.message || 'Could not search Gift Marketplace right now.');
        setApiInfo({
          available: false,
          fallbackEnabled: true,
          message: 'Product search encountered an error. You can paste an Amazon product URL below.',
        });
      } finally {
        setLoading(false);
      }
    },
    [query, category, minPrice, maxPrice]
  );

  useEffect(() => {
    runSearch({ q: '', category: 'ALL', minPrice: '', maxPrice: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function isProductInWishlist(product) {
    return existingItems.some(
      (item) =>
        (product.asin && item.asin === product.asin) ||
        (product.productUrl && item.url === product.productUrl)
    );
  }

  async function handleAddMarketplaceProduct(product) {
    if (disabled || isProductInWishlist(product)) return;
    const key = product.asin || product.title;
    setAddingKey(key);
    setError('');
    setFeedbackMsg('');

    try {
      const catObj = MARKETPLACE_CATEGORIES.find((c) => c.id === product.category);
      const payload = {
        title: product.title,
        ...(product.asin ? { asin: product.asin } : {}),
        ...(product.imageUrl ? { imageUrl: product.imageUrl } : {}),
        ...(product.price !== null && product.price !== undefined
          ? { price: product.price, priceHint: product.price }
          : {}),
        ...(product.currency ? { currency: product.currency } : {}),
        ...(product.priceDisplay ? { priceDisplay: product.priceDisplay } : {}),
        ...(product.rating !== null && product.rating !== undefined ? { rating: product.rating } : {}),
        ...(product.ratingCount !== null && product.ratingCount !== undefined
          ? { ratingCount: product.ratingCount }
          : {}),
        ...(catObj && catObj.id !== 'ALL' ? { category: catObj.label } : {}),
        ...(product.description ? { note: product.description.slice(0, 300) } : {}),
        ...(product.productUrl ? { url: product.productUrl } : {}),
        source: 'AMAZON_CREATORS',
      };

      await onAddItem(payload);
      setFeedbackMsg(`Added "${product.title}" to your private wishlist.`);
    } catch (err) {
      setError(err.message || 'Could not add product to wishlist.');
    } finally {
      setAddingKey('');
    }
  }

  function handleFallbackUrlChange(val) {
    setFallbackUrl(val);
    setFallbackError('');
    const parsed = extractAmazonUrlDetails(val);
    if (parsed.valid && parsed.titleHint && !fallbackTitle.trim()) {
      setFallbackTitle(parsed.titleHint.slice(0, 120));
    }
  }

  async function handleFallbackSubmit(e) {
    e.preventDefault();
    if (disabled) return;
    setFallbackError('');
    setFeedbackMsg('');

    const parsed = extractAmazonUrlDetails(fallbackUrl);
    if (!parsed.valid) {
      setFallbackError(parsed.error || 'Please paste a valid Amazon product URL.');
      return;
    }

    const cleanTitle = fallbackTitle.trim();
    if (!cleanTitle) {
      setFallbackError('Enter a product name for this Amazon link.');
      return;
    }

    let parsedPrice;
    if (fallbackPrice.trim() !== '') {
      parsedPrice = Number(fallbackPrice);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        setFallbackError('Enter a valid non-negative price.');
        return;
      }
    }

    const catObj = MARKETPLACE_CATEGORIES.find((c) => c.id === fallbackCategory);
    setSubmittingFallback(true);
    try {
      await onAddItem({
        title: cleanTitle,
        url: parsed.url,
        ...(parsed.asin ? { asin: parsed.asin } : {}),
        ...(parsedPrice !== undefined
          ? { price: parsedPrice, priceHint: parsedPrice, currency: eventCurrency }
          : {}),
        ...(catObj ? { category: catObj.label } : {}),
        ...(fallbackNote.trim() ? { note: fallbackNote.trim() } : {}),
        source: 'AMAZON_URL',
      });

      setFeedbackMsg(`Added "${cleanTitle}" via Amazon link to your private wishlist.`);
      setFallbackUrl('');
      setFallbackTitle('');
      setFallbackPrice('');
      setFallbackNote('');
    } catch (err) {
      setFallbackError(err.message || 'Could not add this Amazon gift.');
    } finally {
      setSubmittingFallback(false);
    }
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    runSearch();
  }

  function handleSelectCategory(nextCat) {
    setCategory(nextCat);
    runSearch({ category: nextCat });
  }

  function handleApplyBudgetCap() {
    if (!eventBudget) return;
    const cap = String(eventBudget);
    setMaxPrice(cap);
    runSearch({ maxPrice: cap });
  }

  function handleResetFilters() {
    setQuery('');
    setCategory('ALL');
    setMinPrice('');
    setMaxPrice('');
    runSearch({ q: '', category: 'ALL', minPrice: '', maxPrice: '' });
  }

  return (
    <div className={styles.wrap}>
      <form onSubmit={handleSearchSubmit} className={styles.controlsCard}>
        <div className={styles.searchRow}>
          <div className={styles.searchInputWrap}>
            <Search size={16} className={styles.searchIcon} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search gift products"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search gift products by keyword (e.g. headphones, ceramic mug, novel)..."
              className={styles.searchInput}
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search keyword"
                className={styles.clearBtn}
                onClick={() => {
                  setQuery('');
                  runSearch({ q: '' });
                }}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <Button type="submit" loading={loading}>
            Search Gifts
          </Button>
        </div>

        <div className={styles.filterBar}>
          <div className={styles.categoryList} role="group" aria-label="Product categories">
            {MARKETPLACE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={category === cat.id}
                onClick={() => handleSelectCategory(cat.id)}
                className={`${styles.catBtn} ${category === cat.id ? styles.catBtnActive : ''}`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className={styles.priceRow}>
            <div className={styles.priceInputs}>
              <label className={styles.priceLabel}>
                <span>Min</span>
                <input
                  type="number"
                  min="0"
                  aria-label="Minimum price"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="0"
                  className={styles.priceInput}
                />
              </label>
              <label className={styles.priceLabel}>
                <span>Max</span>
                <input
                  type="number"
                  min="0"
                  aria-label="Maximum price"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder={eventBudget ? String(eventBudget) : 'Any'}
                  className={styles.priceInput}
                />
              </label>
              <Button type="submit" variant="secondary" size="sm">
                Apply
              </Button>
              {eventBudget && (
                <button
                  type="button"
                  className={styles.budgetChip}
                  onClick={handleApplyBudgetCap}
                >
                  Under {formatCurrency(eventBudget, eventCurrency)}
                </button>
              )}
              {(query || category !== 'ALL' || minPrice || maxPrice) && (
                <button
                  type="button"
                  className={styles.resetChip}
                  onClick={handleResetFilters}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </form>

      {feedbackMsg && (
        <Alert tone="success">
          <div className={styles.feedbackRow}>
            <span>{feedbackMsg}</span>
          </div>
        </Alert>
      )}

      {error && (
        <Alert tone="error">
          <div className={styles.errorRow}>
            <span>{error}</span>
            <Button type="button" variant="secondary" size="sm" onClick={() => runSearch()}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {loading ? (
        <div className={styles.productGrid}>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
        </div>
      ) : products.length > 0 ? (
        <div className={styles.productGrid}>
          {products.map((product) => {
            const added = isProductInWishlist(product);
            const busy = addingKey === (product.asin || product.title);
            const priceText =
              product.priceDisplay ||
              (product.price !== null && product.price !== undefined
                ? formatCurrency(product.price, product.currency || eventCurrency)
                : 'See price on Amazon');

            return (
              <article key={product.asin || product.title} className={styles.productCard}>
                <div className={styles.imgBox}>
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.title}
                      className={styles.productImg}
                      loading="lazy"
                    />
                  ) : (
                    <div className={styles.imgFallback} aria-hidden="true">
                      <Package size={28} />
                    </div>
                  )}
                  {product.category && product.category !== 'ALL' && (
                    <span className={styles.catBadge}>
                      {MARKETPLACE_CATEGORIES.find((c) => c.id === product.category)?.label ||
                        product.category}
                    </span>
                  )}
                </div>

                <div className={styles.cardBody}>
                  <h3 className={styles.productTitle}>{product.title}</h3>

                  <div className={styles.metaRow}>
                    <span className={styles.price}>{priceText}</span>
                    {product.rating !== null && product.rating !== undefined && (
                      <span className={styles.rating} aria-label={`Rated ${product.rating} out of 5`}>
                        <Star size={13} className={styles.starIcon} aria-hidden="true" />
                        <span>{product.rating.toFixed(1)}</span>
                        {product.ratingCount ? (
                          <span className={styles.ratingCount}>({product.ratingCount})</span>
                        ) : null}
                      </span>
                    )}
                  </div>
                </div>

                <div className={styles.cardActions}>
                  <div className={styles.primaryActions}>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setSelectedProduct(product)}
                    >
                      <Eye size={14} aria-hidden="true" />
                      View Product
                    </Button>
                    <Button
                      type="button"
                      variant={added ? 'secondary' : 'primary'}
                      size="sm"
                      disabled={disabled || added}
                      loading={busy}
                      onClick={() => handleAddMarketplaceProduct(product)}
                    >
                      {added ? (
                        <>
                          <Check size={14} aria-hidden="true" />
                          Added
                        </>
                      ) : (
                        <>
                          <Plus size={14} aria-hidden="true" />
                          Add to Wishlist
                        </>
                      )}
                    </Button>
                  </div>

                  {product.productUrl && (
                    <a
                      href={product.productUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.amazonLink}
                    >
                      <span>Buy on Amazon</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        apiInfo.available && (
          <EmptyState
            icon={ShoppingBag}
            title="No matching gifts found"
            description="Try broader keywords, switch category, or widen your price range."
            action={
              <Button type="button" variant="secondary" onClick={handleResetFilters}>
                Clear Filters
              </Button>
            }
          />
        )
      )}

      {/* Fallback card when Amazon Creators API is unavailable or unconfigured */}
      {(!apiInfo.available || apiInfo.fallbackEnabled) && !disabled && (
        <section
          className={styles.fallbackBox}
          aria-label="Fallback Amazon gift link entry"
        >
          <div className={styles.fallbackHeader}>
            <div className={styles.fallbackTitleRow}>
              <Link2 size={17} className={styles.fallbackIcon} aria-hidden="true" />
              <h3 id="amazon-url-fallback-heading" className={styles.fallbackTitle}>
                Add Gift by Amazon Product URL
              </h3>
            </div>
            {!apiInfo.available && (
              <Badge tone="gold">API Fallback Active</Badge>
            )}
          </div>

          {!apiInfo.available && apiInfo.message && (
            <Alert tone="info">{apiInfo.message}</Alert>
          )}

          <form onSubmit={handleFallbackSubmit} className={styles.fallbackForm}>
            {fallbackError && <Alert tone="error">{fallbackError}</Alert>}

            <div className={styles.fallbackGrid}>
              <div className={styles.fullSpan}>
                <Input
                  id="mk-fallback-url"
                  label="Amazon Product URL *"
                  type="url"
                  value={fallbackUrl}
                  onChange={(e) => handleFallbackUrlChange(e.target.value)}
                  placeholder="https://www.amazon.in/dp/B0..."
                />
              </div>

              <Input
                id="mk-fallback-title"
                label="Product Name *"
                type="text"
                value={fallbackTitle}
                onChange={(e) => setFallbackTitle(e.target.value)}
                placeholder="e.g. Insulated Stainless Travel Mug"
                maxLength={200}
              />

              <div className={styles.selectField}>
                <label htmlFor="mk-fallback-category" className={styles.selectLabel}>
                  Category
                </label>
                <select
                  id="mk-fallback-category"
                  value={fallbackCategory}
                  onChange={(e) => setFallbackCategory(e.target.value)}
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
                step="1"
                value={fallbackPrice}
                onChange={(e) => setFallbackPrice(e.target.value)}
                placeholder="799"
              />

              <Input
                id="mk-fallback-note"
                label="Color / Size / Note (optional)"
                type="text"
                value={fallbackNote}
                onChange={(e) => setFallbackNote(e.target.value)}
                placeholder="Optional preference"
                maxLength={300}
              />
            </div>

            <div className={styles.fallbackActions}>
              <Button type="submit" loading={submittingFallback}>
                <Plus size={15} aria-hidden="true" />
                Add Amazon Gift to Wishlist
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Product Detail Modal */}
      <Modal
        open={Boolean(selectedProduct)}
        title={selectedProduct?.title || 'Product Details'}
        onClose={() => setSelectedProduct(null)}
      >
        {selectedProduct && (
          <div className={styles.detailModal}>
            <div className={styles.detailMedia}>
              {selectedProduct.imageUrl ? (
                <img
                  src={selectedProduct.imageUrl}
                  alt={selectedProduct.title}
                  className={styles.detailImg}
                />
              ) : (
                <div className={styles.imgFallback} aria-hidden="true">
                  <Package size={36} />
                </div>
              )}
            </div>

            <div className={styles.detailMeta}>
              <span className={styles.detailPrice}>
                {selectedProduct.priceDisplay ||
                  (selectedProduct.price !== null && selectedProduct.price !== undefined
                    ? formatCurrency(selectedProduct.price, selectedProduct.currency || eventCurrency)
                    : 'Check price on Amazon')}
              </span>
              {selectedProduct.rating !== null && selectedProduct.rating !== undefined && (
                <span className={styles.rating}>
                  <Star size={14} className={styles.starIcon} aria-hidden="true" />
                  <span>{selectedProduct.rating.toFixed(1)}</span>
                  {selectedProduct.ratingCount ? (
                    <span className={styles.ratingCount}>
                      ({selectedProduct.ratingCount} ratings)
                    </span>
                  ) : null}
                </span>
              )}
            </div>

            {selectedProduct.description && (
              <p className={styles.detailDesc}>{selectedProduct.description}</p>
            )}

            <div className={styles.detailFooter}>
              <Button
                type="button"
                variant={isProductInWishlist(selectedProduct) ? 'secondary' : 'primary'}
                disabled={disabled || isProductInWishlist(selectedProduct)}
                loading={addingKey === (selectedProduct.asin || selectedProduct.title)}
                onClick={() => handleAddMarketplaceProduct(selectedProduct)}
              >
                {isProductInWishlist(selectedProduct) ? (
                  <>
                    <Check size={15} aria-hidden="true" />
                    Added to Wishlist
                  </>
                ) : (
                  <>
                    <Plus size={15} aria-hidden="true" />
                    Add to Wishlist
                  </>
                )}
              </Button>

              {selectedProduct.productUrl && (
                <a
                  href={selectedProduct.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.amazonDetailBtn}
                >
                  <span>Buy on Amazon</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
