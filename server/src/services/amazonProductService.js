'use strict';

const DEFAULT_TOKEN_URLS = {
  NA: 'https://api.amazon.com/auth/o2/token',
  EU: 'https://api.amazon.co.uk/auth/o2/token',
  FE: 'https://api.amazon.co.jp/auth/o2/token',
};

const DEFAULT_SEARCH_ENDPOINT = 'https://creatorsapi.amazon/catalog/v1/searchItems';

const PRODUCT_CATEGORIES = [
  { id: 'ALL', label: 'All' },
  { id: 'ELECTRONICS', label: 'Electronics', searchIndex: 'Electronics' },
  { id: 'FASHION', label: 'Fashion', searchIndex: 'Fashion' },
  { id: 'BOOKS', label: 'Books', searchIndex: 'Books' },
  { id: 'ACCESSORIES', label: 'Accessories', keywordSuffix: 'accessories' },
  { id: 'HOME_LIFESTYLE', label: 'Home and Lifestyle', searchIndex: 'HomeAndKitchen' },
];

function getTokenUrl(cfg) {
  if (cfg.tokenUrl) return cfg.tokenUrl;
  return DEFAULT_TOKEN_URLS[cfg.region] || DEFAULT_TOKEN_URLS.EU;
}

function normalizePriceNumber(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const num = Number(val.replace(/[^0-9.]/g, ''));
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

function normalizeCreatorsItem(rawItem, fallbackCategory) {
  const asin = rawItem?.asin || null;
  const title = rawItem?.itemInfo?.title?.displayValue || '';
  if (!title) return null;

  const primaryImg = rawItem?.images?.primary;
  const imageUrl =
    primaryImg?.large?.url ||
    primaryImg?.medium?.url ||
    primaryImg?.small?.url ||
    null;

  const listing = rawItem?.offers?.listings?.[0] || rawItem?.offersV2?.listings?.[0] || null;
  const priceObj = listing?.price || null;
  const price = normalizePriceNumber(priceObj?.amount ?? priceObj?.money?.amount);
  const currency = priceObj?.currency || priceObj?.money?.currencyCode || null;
  const priceDisplay = priceObj?.displayAmount || (price !== null && currency ? `${currency} ${price}` : null);

  const rating =
    typeof rawItem?.customerReviews?.starRating?.value === 'number'
      ? rawItem.customerReviews.starRating.value
      : null;
  const ratingCount =
    typeof rawItem?.customerReviews?.count === 'number'
      ? rawItem.customerReviews.count
      : null;

  const features = rawItem?.itemInfo?.features?.displayValues;
  const description = Array.isArray(features) && features.length > 0 ? features.slice(0, 2).join(' ') : null;

  return {
    asin,
    title,
    imageUrl,
    price,
    currency,
    priceDisplay,
    rating,
    ratingCount,
    category: fallbackCategory && fallbackCategory !== 'ALL' ? fallbackCategory : 'ALL',
    description,
    productUrl: rawItem?.detailPageURL || (asin ? `https://www.amazon.in/dp/${asin}` : null),
  };
}

/**
 * Create the backend product search service backed by the Amazon Creators API (OAuth 2.0 LwA).
 * Does NOT scrape HTML, does NOT use deprecated PA-API 5.0, and NEVER fabricates product results.
 */
function createAmazonProductService(deps = {}) {
  const fetchFn = deps.fetchImpl || globalThis.fetch;
  const cfg = deps.amazonCreators || {};

  let tokenCache = {
    accessToken: null,
    expiresAtMs: 0,
    cacheKey: null,
  };

  function isConfigured() {
    return Boolean(cfg.clientId && cfg.clientSecret && cfg.partnerTag);
  }

  async function getAccessToken() {
    const tokenUrl = getTokenUrl(cfg);
    const cacheKey = `${cfg.clientId}:${tokenUrl}`;
    const now = Date.now();

    if (tokenCache.accessToken && tokenCache.cacheKey === cacheKey && now < tokenCache.expiresAtMs - 60_000) {
      return tokenCache.accessToken;
    }

    const res = await fetchFn(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        scope: 'creatorsapi::default',
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`LwA token request failed (${res.status}): ${text || res.statusText}`);
    }

    const data = await res.json();
    if (!data?.access_token) {
      throw new Error('LwA token response did not include access_token.');
    }

    const expiresInSec = Number(data.expires_in || 3600);
    tokenCache = {
      accessToken: data.access_token,
      expiresAtMs: now + expiresInSec * 1000,
      cacheKey,
    };
    return data.access_token;
  }

  async function searchProducts({ q = '', category = 'ALL', minPrice, maxPrice, page = 1 } = {}) {
    const cleanQuery = String(q || '').trim();
    const categoryDef = PRODUCT_CATEGORIES.find((c) => c.id === category) || PRODUCT_CATEGORIES[0];

    if (!isConfigured()) {
      return {
        configured: false,
        available: false,
        reason: 'AMAZON_CREATORS_NOT_CONFIGURED',
        message:
          'Amazon Creators API credentials are not configured on the backend. Use the Amazon product link fallback to add gifts to your wishlist.',
        products: [],
        categories: PRODUCT_CATEGORIES,
        fallbackEnabled: true,
      };
    }

    const effectiveKeywords = cleanQuery
      ? categoryDef.keywordSuffix
        ? `${cleanQuery} ${categoryDef.keywordSuffix}`
        : cleanQuery
      : categoryDef.id !== 'ALL'
        ? categoryDef.label
        : 'gift ideas';

    try {
      const accessToken = await getAccessToken();
      const marketplace = cfg.marketplace || 'www.amazon.in';
      const endpoint = cfg.endpoint || DEFAULT_SEARCH_ENDPOINT;

      const body = {
        keywords: effectiveKeywords,
        partnerTag: cfg.partnerTag,
        marketplace,
        itemPage: page,
        resources: [
          'images.primary.medium',
          'images.primary.large',
          'itemInfo.title',
          'itemInfo.features',
          'offers.listings.price',
          'customerReviews.starRating',
          'customerReviews.count',
        ],
      };

      if (categoryDef.searchIndex) {
        body.searchIndex = categoryDef.searchIndex;
      }
      if (Number.isFinite(minPrice) && minPrice >= 0) {
        body.minPrice = Math.round(minPrice * 100);
      }
      if (Number.isFinite(maxPrice) && maxPrice > 0) {
        body.maxPrice = Math.round(maxPrice * 100);
      }

      const res = await fetchFn(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'x-marketplace': marketplace,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        return {
          configured: true,
          available: false,
          reason: 'AMAZON_CREATORS_ERROR',
          message: `Amazon Creators API returned status ${res.status}. You can still paste an Amazon product URL below.`,
          detail: errText ? errText.slice(0, 200) : undefined,
          products: [],
          categories: PRODUCT_CATEGORIES,
          fallbackEnabled: true,
        };
      }

      const payload = await res.json();
      const rawItems = payload?.searchResult?.items || [];
      let products = rawItems
        .map((item) => normalizeCreatorsItem(item, categoryDef.id))
        .filter(Boolean);

      if (Number.isFinite(minPrice)) {
        products = products.filter((p) => p.price === null || p.price >= minPrice);
      }
      if (Number.isFinite(maxPrice)) {
        products = products.filter((p) => p.price === null || p.price <= maxPrice);
      }

      return {
        configured: true,
        available: true,
        reason: null,
        message: products.length === 0 ? 'No matching products found on Amazon for these filters.' : null,
        products,
        categories: PRODUCT_CATEGORIES,
        fallbackEnabled: true,
      };
    } catch (err) {
      return {
        configured: true,
        available: false,
        reason: 'AMAZON_CREATORS_UNAVAILABLE',
        message: err?.message || 'Unable to reach Amazon Creators API right now.',
        products: [],
        categories: PRODUCT_CATEGORIES,
        fallbackEnabled: true,
      };
    }
  }

  return {
    isConfigured,
    searchProducts,
  };
}

module.exports = {
  PRODUCT_CATEGORIES,
  normalizeCreatorsItem,
  createAmazonProductService,
};
