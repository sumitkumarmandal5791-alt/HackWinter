'use strict';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createCoreApp } = require('../src/handlers/coreApi');
const { createDrawApp } = require('../src/handlers/drawHandler');
const { createMyMatchApp } = require('../src/handlers/myMatchHandler');
const { getConfig } = require('../src/config/env');
const { validateAssignments } = require('../src/algorithms/drawAlgorithm');
const { createMockDynamoClient } = require('./helpers/mockDynamoClient');
const { createLambdaInvoker } = require('./helpers/invokeLambdaApp');

describe('Milestone 5: Wishlists, DrawFunction & MyMatchFunction privacy', () => {
  let invokeCore;
  let invokeDraw;
  let invokeMatch;
  let docClient;
  let config;

  const organizer = { userId: 'u-org', email: 'org@example.com', name: 'Sumit' };
  const alice = { userId: 'u-alice', email: 'alice@example.com', name: 'Alice' };
  const bob = { userId: 'u-bob', email: 'bob@example.com', name: 'Bob' };
  const charlie = { userId: 'u-charlie', email: 'charlie@example.com', name: 'Charlie' };
  const outsider = { userId: 'u-outsider', email: 'out@example.com', name: 'Outsider' };

  beforeEach(() => {
    config = getConfig({
      AWS_REGION: 'ap-southeast-2',
      APP_ENV: 'test',
      ALLOWED_ORIGIN: 'http://localhost:5173',
      ASSIGNMENTS_TABLE: 'SecretSanta-Assignments-test',
    });

    const coreConfig = {
      ...config,
      tables: { ...config.tables, assignments: null },
    };

    docClient = createMockDynamoClient(config.tables);
    invokeCore = createLambdaInvoker(createCoreApp({ config: coreConfig, docClient }));
    invokeDraw = createLambdaInvoker(createDrawApp({ config, docClient }));
    invokeMatch = createLambdaInvoker(createMyMatchApp({ config, docClient }));
  });

  async function setupEvent({ organizerParticipates = true, participants = [alice, bob, charlie] } = {}) {
    const createRes = await invokeCore('/events', {
      method: 'POST',
      user: organizer,
      body: {
        name: 'HackWinter Secret Santa',
        budget: 500,
        currency: 'INR',
        organizerParticipates,
      },
    });
    const event = createRes.data.event;

    for (const user of participants) {
      await invokeCore(`/invites/${event.inviteCode}/join`, {
        method: 'POST',
        user,
        body: { displayName: user.name, city: 'Delhi' },
      });
    }
    return event;
  }

  it('allows active participants to manage only their own private wishlist', async () => {
    const event = await setupEvent({ organizerParticipates: false });

    // Non-participating organizer has no wishlist
    const orgWishlist = await invokeCore(`/events/${event.eventId}/my-wishlist`, {
      user: organizer,
    });
    assert.equal(orgWishlist.status, 403);

    // Reject javascript: URL
    const badUrl = await invokeCore(`/events/${event.eventId}/my-wishlist`, {
      method: 'PUT',
      user: alice,
      body: { items: [{ title: 'Book', url: 'javascript:alert(1)' }] },
    });
    assert.equal(badUrl.status, 400);

    // Alice sets her private wishlist
    const putRes = await invokeCore(`/events/${event.eventId}/my-wishlist`, {
      method: 'PUT',
      user: alice,
      body: {
        items: [
          { title: 'Clean Code Book', priceHint: 450, note: 'Paperback' },
          { title: 'Filter Coffee', url: 'https://example.com/coffee' },
        ],
      },
    });
    assert.equal(putRes.status, 200);
    assert.equal(putRes.data.items.length, 2);

    // Bob reads his own wishlist (empty — does not see Alice's)
    const bobRead = await invokeCore(`/events/${event.eventId}/my-wishlist`, { user: bob });
    assert.equal(bobRead.status, 200);
    assert.deepEqual(bobRead.data.items, []);

    // Lock wishlist when COMPLETED
    docClient._store.get(config.tables.events).get(event.eventId).status = 'COMPLETED';
    const lockedPut = await invokeCore(`/events/${event.eventId}/my-wishlist`, {
      method: 'PUT',
      user: alice,
      body: { items: [] },
    });
    assert.equal(lockedPut.status, 409);
  });

  it('rejects unauthorized or premature draws and impossible constraints without writing assignments', async () => {
    const event = await setupEvent({ organizerParticipates: false, participants: [alice, bob] });

    // Non-organizer cannot run draw
    const nonOrgDraw = await invokeDraw(`/events/${event.eventId}/draw`, {
      method: 'POST',
      user: alice,
    });
    assert.equal(nonOrgDraw.status, 403);

    // Fewer than 3 participants fails cleanly
    const tooSmallDraw = await invokeDraw(`/events/${event.eventId}/draw`, {
      method: 'POST',
      user: organizer,
    });
    assert.equal(tooSmallDraw.status, 400);
    assert.equal(tooSmallDraw.data.error.code, 'INSUFFICIENT_PARTICIPANTS');

    // Add Charlie and create impossible exclusions (Alice blocks Bob & Charlie)
    await invokeCore(`/invites/${event.inviteCode}/join`, {
      method: 'POST',
      user: charlie,
      body: { displayName: 'Charlie' },
    });
    await invokeCore(`/events/${event.eventId}/restrictions`, {
      method: 'POST',
      user: organizer,
      body: { giverId: alice.userId, receiverId: bob.userId, bidirectional: false },
    });
    await invokeCore(`/events/${event.eventId}/restrictions`, {
      method: 'POST',
      user: organizer,
      body: { giverId: alice.userId, receiverId: charlie.userId, bidirectional: false },
    });

    const impossibleDraw = await invokeDraw(`/events/${event.eventId}/draw`, {
      method: 'POST',
      user: organizer,
    });
    assert.equal(impossibleDraw.status, 422);
    assert.equal(impossibleDraw.data.error.code, 'IMPOSSIBLE_CONSTRAINTS');

    // Verify event stayed OPEN and AssignmentsTable is empty
    assert.equal(docClient._store.get(config.tables.events).get(event.eventId).status, 'OPEN');
    assert.equal(docClient._store.get(config.tables.assignments).size, 0);
  });

  it('runs atomic draw, hides pairs from organizer & response, prevents double draw, and serves private matches', async () => {
    const event = await setupEvent({
      organizerParticipates: false,
      participants: [alice, bob, charlie],
    });

    // Wishlist for Charlie
    await invokeCore(`/events/${event.eventId}/my-wishlist`, {
      method: 'PUT',
      user: charlie,
      body: { items: [{ title: 'Desk Lamp', priceHint: 499 }] },
    });

    // Before draw: my-match returns 409 DRAW_NOT_READY
    const preDrawMatch = await invokeMatch(`/events/${event.eventId}/my-match`, { user: alice });
    assert.equal(preDrawMatch.status, 409);
    assert.equal(preDrawMatch.data.error.code, 'DRAW_NOT_READY');

    // Add exclusion: Alice cannot gift Bob
    const exclusions = [{ giverId: alice.userId, receiverId: bob.userId }];
    await invokeCore(`/events/${event.eventId}/restrictions`, {
      method: 'POST',
      user: organizer,
      body: { ...exclusions[0], bidirectional: false },
    });

    // Run draw
    const drawRes = await invokeDraw(`/events/${event.eventId}/draw`, {
      method: 'POST',
      user: organizer,
    });
    assert.equal(drawRes.status, 201);
    assert.deepEqual(Object.keys(drawRes.data).sort(), ['participantCount', 'status', 'strategy']);
    assert.equal(drawRes.data.status, 'DRAWN');
    assert.equal(drawRes.data.participantCount, 3);
    assert.equal(drawRes.data.assignments, undefined);

    // Duplicate draw blocked with 409
    const dupDraw = await invokeDraw(`/events/${event.eventId}/draw`, {
      method: 'POST',
      user: organizer,
    });
    assert.equal(dupDraw.status, 409);
    assert.equal(dupDraw.data.error.code, 'DRAW_ALREADY_GENERATED');

    // Non-participating organizer & outsider CANNOT read anyone's match
    const orgMatch = await invokeMatch(`/events/${event.eventId}/my-match`, { user: organizer });
    assert.equal(orgMatch.status, 403);
    const outMatch = await invokeMatch(`/events/${event.eventId}/my-match`, { user: outsider });
    assert.equal(outMatch.status, 403);

    // Query parameter userId spoofing is ignored (always uses Cognito sub)
    // Also verify updating recipient profile shipping address reflects on /my-match while remaining hidden on /participants
    await invokeCore('/me', {
      method: 'PUT',
      user: charlie,
      body: { name: 'Charlie', city: 'Pune', address: '101 Pine Road, Pune 411001' },
    });
    const participantListCheck = await invokeCore(`/events/${event.eventId}/participants`, {
      user: organizer,
    });
    assert.equal(participantListCheck.status, 200);
    assert.equal(participantListCheck.data.participants[0].address, undefined);

    const aliceSpoof = await invokeMatch(
      `/events/${event.eventId}/my-match?userId=${bob.userId}`,
      { user: alice }
    );
    assert.equal(aliceSpoof.status, 200);
    // With Alice->Bob forbidden in {Alice, Bob, Charlie}, Alice MUST get Charlie!
    assert.equal(aliceSpoof.data.recipient.userId, charlie.userId);
    assert.equal(aliceSpoof.data.recipient.address, '101 Pine Road, Pune 411001');
    assert.equal(aliceSpoof.data.recipient.wishlist[0].title, 'Desk Lamp');

    // Verify all 3 participants' private matches form a valid Secret Santa cycle
    const bobMatch = await invokeMatch(`/events/${event.eventId}/my-match`, { user: bob });
    const charlieMatch = await invokeMatch(`/events/${event.eventId}/my-match`, { user: charlie });

    const observedPairs = [
      { giverId: alice.userId, receiverId: aliceSpoof.data.recipient.userId },
      { giverId: bob.userId, receiverId: bobMatch.data.recipient.userId },
      { giverId: charlie.userId, receiverId: charlieMatch.data.recipient.userId },
    ];
    const check = validateAssignments(
      observedPairs,
      [alice.userId, bob.userId, charlie.userId],
      exclusions
    );
    assert.equal(check.valid, true);
    assert.equal(check.isSingleCycle, true);
  });
});
