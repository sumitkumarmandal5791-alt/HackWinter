'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createAmazonProductService } = require('../src/services/amazonProductService');
const { createCoreApp } = require('../src/handlers/coreApi');
const { getConfig } = require('../src/config/env');
const { createMockDynamoClient } = require('./helpers/mockDynamoClient');
const { createLambdaInvoker } = require('./helpers/invokeLambdaApp');

describe('Gift Marketplace backend service & authenticated routes', () => {
  it('returns honest fallback status without faking products when Creators API credentials are missing', async () => {
    const service = createAmazonProductService({ amazonCreators: {} });
    const res = await service.searchProducts({ q: 'headphones', category: 'ELECTRONICS' });

    assert.equal(res.configured, false);
    assert.equal(res.available, false);
    assert.equal(res.fallbackEnabled, true);
    assert.deepEqual(res.products, []);
  });

  it('fetches LwA token once, calls Amazon Creators API searchItems, normalizes results, and filters price range', async () => {
    const calls = [];
    const mockFetch = async (url, opts) => {
      calls.push({ url, opts });
      if (url.includes('/auth/o2/token')) {
        return {
          ok: true,
          json: async () => ({ access_token: 'lwa-token-123', expires_in: 3600 }),
        };
      }
      if (url.includes('/catalog/v1/searchItems')) {
        return {
          ok: true,
          json: async () => ({
            searchResult: {
              items: [
                {
                  asin: 'B0TEST0001',
                  detailPageURL: 'https://www.amazon.in/dp/B0TEST0001',
                  itemInfo: {
                    title: { displayValue: 'Wireless Studio Headphones' },
                    features: { displayValues: ['Bluetooth 5.3', '30h battery'] },
                  },
                  images: {
                    primary: { large: { url: 'https://m.media-amazon.com/images/I/test1.jpg' } },
                  },
                  offers: {
                    listings: [{ price: { amount: 1499, currency: 'INR', displayAmount: '₹1,499' } }],
                  },
                  customerReviews: { starRating: { value: 4.4 }, count: 312 },
                },
                {
                  asin: 'B0TEST0002',
                  detailPageURL: 'https://www.amazon.in/dp/B0TEST0002',
                  itemInfo: { title: { displayValue: 'Luxury Audio Pro' } },
                  offers: {
                    listings: [{ price: { amount: 9999, currency: 'INR', displayAmount: '₹9,999' } }],
                  },
                },
              ],
            },
          }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const service = createAmazonProductService({
      fetchImpl: mockFetch,
      amazonCreators: {
        clientId: 'cid',
        clientSecret: 'csec',
        partnerTag: 'tag-21',
        region: 'EU',
        marketplace: 'www.amazon.in',
      },
    });

    const res = await service.searchProducts({
      q: 'headphones',
      category: 'ELECTRONICS',
      minPrice: 500,
      maxPrice: 2000,
    });

    assert.equal(res.configured, true);
    assert.equal(res.available, true);
    assert.equal(res.products.length, 1);
    assert.equal(res.products[0].asin, 'B0TEST0001');
    assert.equal(res.products[0].price, 1499);
    assert.equal(res.products[0].rating, 4.4);
    assert.equal(calls.length, 2);

    // Second call reuses cached LwA token
    await service.searchProducts({ q: 'speaker', category: 'ELECTRONICS' });
    assert.equal(calls.length, 3);
  });

  it('serves authenticated /products/search and persists/removes wishlist items in DynamoDB per user and event', async () => {
    const config = getConfig({
      AWS_REGION: 'ap-southeast-2',
      APP_ENV: 'test',
      ALLOWED_ORIGIN: 'http://localhost:5173',
    });
    const docClient = createMockDynamoClient({
      ...config.tables,
      assignments: null,
    });
    const invoke = createLambdaInvoker(createCoreApp({ config, docClient }));

    const organizer = { userId: 'org-1', email: 'org@example.com', name: 'Org' };
    const alice = { userId: 'alice-1', email: 'alice@example.com', name: 'Alice' };

    // Unauthenticated search rejected
    const unauth = await invoke('/products/search?q=mug');
    assert.equal(unauth.status, 401);

    // Create event (organizer does not participate) & join as Alice
    const created = await invoke('/events', {
      method: 'POST',
      user: organizer,
      body: { name: 'Marketplace Test Swap', budget: 1500, currency: 'INR', organizerParticipates: false },
    });
    assert.equal(created.status, 201);
    const { eventId, inviteCode } = created.data.event;

    const joined = await invoke(`/invites/${inviteCode}/join`, {
      method: 'POST',
      user: alice,
      body: { displayName: 'Alice', city: 'Pune' },
    });
    assert.equal(joined.status, 201);

    // Authenticated product search falls back gracefully when credentials missing
    const searchRes = await invoke('/products/search?q=mug&category=HOME_LIFESTYLE', {
      user: alice,
    });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.fallbackEnabled, true);

    // Alice adds a Gift Marketplace item
    const addRes = await invoke(`/events/${eventId}/my-wishlist/items`, {
      method: 'POST',
      user: alice,
      body: {
        title: 'Ceramic Pour-Over Mug',
        url: 'https://www.amazon.in/dp/B0TEST9999',
        asin: 'B0TEST9999',
        price: 799,
        priceHint: 799,
        currency: 'INR',
        rating: 4.5,
        category: 'Home and Lifestyle',
        source: 'AMAZON_URL',
      },
    });
    assert.equal(addRes.status, 201);
    assert.equal(addRes.data.items.length, 1);
    const addedItemId = addRes.data.item.itemId;
    assert.ok(addedItemId);

    // Duplicate ASIN is blocked cleanly
    const dupRes = await invoke(`/events/${eventId}/my-wishlist/items`, {
      method: 'POST',
      user: alice,
      body: {
        title: 'Ceramic Pour-Over Mug',
        asin: 'B0TEST9999',
        url: 'https://www.amazon.in/dp/B0TEST9999',
      },
    });
    assert.equal(dupRes.status, 409);

    // Organizer cannot access or mutate Alice's wishlist, and participant list hides wishlist contents
    const listMembers = await invoke(`/events/${eventId}/participants`, {
      user: organizer,
    });
    assert.equal(listMembers.status, 200);
    assert.equal(listMembers.data.participants[0].hasWishlist, true);
    assert.equal(listMembers.data.participants[0].wishlist, undefined);

    const orgAddAttempt = await invoke(`/events/${eventId}/my-wishlist/items`, {
      method: 'POST',
      user: organizer,
      body: { title: 'Intrude' },
    });
    assert.equal(orgAddAttempt.status, 403);

    // Alice removes her wishlist item
    const delRes = await invoke(`/events/${eventId}/my-wishlist/items/${encodeURIComponent(addedItemId)}`, {
      method: 'DELETE',
      user: alice,
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.data.items.length, 0);

    // Budget cap enforcement: reject item over event budget (1500) and cumulative overflow
    const overBudgetItem = await invoke(`/events/${eventId}/my-wishlist/items`, {
      method: 'POST',
      user: alice,
      body: { title: 'Luxury Headphones', priceHint: 2000 },
    });
    assert.equal(overBudgetItem.status, 400);
    assert.equal(overBudgetItem.data.error.code, 'BUDGET_EXCEEDED');

    const firstValid = await invoke(`/events/${eventId}/my-wishlist/items`, {
      method: 'POST',
      user: alice,
      body: { title: 'Travel Mug', priceHint: 900 },
    });
    assert.equal(firstValid.status, 201);

    const cumulativeOver = await invoke(`/events/${eventId}/my-wishlist/items`, {
      method: 'POST',
      user: alice,
      body: { title: 'Tea Gift Set', priceHint: 700 },
    });
    assert.equal(cumulativeOver.status, 400);
    assert.equal(cumulativeOver.data.error.code, 'BUDGET_EXCEEDED');

    const putOver = await invoke(`/events/${eventId}/my-wishlist`, {
      method: 'PUT',
      user: alice,
      body: { items: [{ title: 'Item A', priceHint: 1000 }, { title: 'Item B', priceHint: 600 }] },
    });
    assert.equal(putOver.status, 400);
    assert.equal(putOver.data.error.code, 'BUDGET_EXCEEDED');
  });
});
