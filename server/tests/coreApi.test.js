'use strict';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createCoreApp } = require('../src/handlers/coreApi');
const { createLambdaHandler } = require('../src/handlers/lambdaAppFactory');
const { getConfig } = require('../src/config/env');
const { createMockDynamoClient } = require('./helpers/mockDynamoClient');
const { createLambdaInvoker } = require('./helpers/invokeLambdaApp');

describe('CoreApiFunction integration (API Gateway v2 + Cognito Claims)', () => {
  let invoke;
  let docClient;
  let config;

  const organizer = { userId: 'user-org-1', email: 'org@example.com', name: 'Sumit' };
  const alice = { userId: 'user-alice-2', email: 'alice@example.com', name: 'Alice' };
  const bob = { userId: 'user-bob-3', email: 'bob@example.com', name: 'Bob' };
  const outsider = { userId: 'user-out-4', email: 'out@example.com', name: 'Outsider' };

  beforeEach(() => {
    config = getConfig({
      AWS_REGION: 'ap-southeast-2',
      APP_ENV: 'test',
      ALLOWED_ORIGIN: 'http://localhost:5173',
    });
    docClient = createMockDynamoClient({
      ...config.tables,
      assignments: 'SecretSanta-Assignments-test',
    });

    const app = createCoreApp({ config, docClient });
    invoke = createLambdaInvoker(app);
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await invoke('/events');
    assert.equal(res.status, 401);
    assert.equal(res.data.error.code, 'UNAUTHORIZED');
  });

  it('creates an event, prevents duplicate joins, and enforces participant privacy', async () => {
    // 1. Update user profile
    const meRes = await invoke('/me', {
      method: 'PUT',
      user: organizer,
      body: { name: 'Sumit Sharma', city: 'Pune' },
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.user.city, 'Pune');

    // 2. Create event
    const createRes = await invoke('/events', {
      method: 'POST',
      user: organizer,
      body: {
        name: 'Winter Office Exchange',
        budget: 750,
        currency: 'INR',
        organizerParticipates: true,
      },
    });
    assert.equal(createRes.status, 201);
    const { event } = createRes.data;
    assert.equal(event.status, 'OPEN');
    assert.ok(event.inviteCode);

    // 3. Preview invite & join
    const inviteRes = await invoke(`/invites/${event.inviteCode}`, { user: alice });
    assert.equal(inviteRes.status, 200);
    assert.equal(inviteRes.data.alreadyJoined, false);

    const joinRes = await invoke(`/invites/${event.inviteCode}/join`, {
      method: 'POST',
      user: alice,
      body: { displayName: 'Alice W', city: 'Bengaluru' },
    });
    assert.equal(joinRes.status, 201);

    // 4. Duplicate join blocked with 409
    const dupRes = await invoke(`/invites/${event.inviteCode}/join`, {
      method: 'POST',
      user: alice,
      body: {},
    });
    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.data.error.code, 'ALREADY_JOINED');

    // 5. Outsider cannot view participants
    const outsiderRes = await invoke(`/events/${event.eventId}/participants`, {
      user: outsider,
    });
    assert.equal(outsiderRes.status, 403);

    // 6. Private wishlist items in DB are never exposed via /participants
    const pTable = docClient._store.get(config.tables.participants);
    const aliceKey = `${event.eventId}#${alice.userId}`;
    pTable.get(aliceKey).wishlist = [{ title: 'Kindle Case', note: 'Blue' }];

    const listRes = await invoke(`/events/${event.eventId}/participants`, {
      user: organizer,
    });
    assert.equal(listRes.status, 200);
    const aliceRow = listRes.data.participants.find((p) => p.userId === alice.userId);
    assert.equal(aliceRow.hasWishlist, true);
    assert.equal(aliceRow.wishlist, undefined);
  });

  it('rejects joins when deadline passed or event is no longer OPEN', async () => {
    const pastDeadline = new Date(Date.now() - 60_000).toISOString();
    const res1 = await invoke('/events', {
      method: 'POST',
      user: organizer,
      body: {
        name: 'Expired Event',
        budget: 500,
        registrationDeadline: pastDeadline,
      },
    });
    const ev1 = res1.data.event;

    const joinExpired = await invoke(`/invites/${ev1.inviteCode}/join`, {
      method: 'POST',
      user: alice,
      body: {},
    });
    assert.equal(joinExpired.status, 409);
    assert.equal(joinExpired.data.error.code, 'REGISTRATION_CLOSED');

    // Mark event DRAWN directly in DB and test join rejection
    docClient._store.get(config.tables.events).get(ev1.eventId).status = 'DRAWN';
    const joinDrawn = await invoke(`/invites/${ev1.inviteCode}/join`, {
      method: 'POST',
      user: bob,
      body: {},
    });
    assert.equal(joinDrawn.status, 409);
    assert.equal(joinDrawn.data.error.code, 'EVENT_NOT_OPEN');
  });

  it('enforces organizer-only restriction management and blocks duplicates or post-draw edits', async () => {
    const createRes = await invoke('/events', {
      method: 'POST',
      user: organizer,
      body: { name: 'Team Exchange', budget: 1000, organizerParticipates: true },
    });
    const { event } = createRes.data;

    await invoke(`/invites/${event.inviteCode}/join`, {
      method: 'POST',
      user: alice,
      body: {},
    });
    await invoke(`/invites/${event.inviteCode}/join`, {
      method: 'POST',
      user: bob,
      body: {},
    });

    // Non-organizer cannot add or list restrictions
    const forbidAdd = await invoke(`/events/${event.eventId}/restrictions`, {
      method: 'POST',
      user: alice,
      body: { giverId: alice.userId, receiverId: bob.userId, bidirectional: true },
    });
    assert.equal(forbidAdd.status, 403);

    // Organizer adds bidirectional restriction
    const addRes = await invoke(`/events/${event.eventId}/restrictions`, {
      method: 'POST',
      user: organizer,
      body: { giverId: alice.userId, receiverId: bob.userId, bidirectional: true },
    });
    assert.equal(addRes.status, 201);
    assert.equal(addRes.data.restrictions.length, 2);

    // Duplicate blocked
    const dupRule = await invoke(`/events/${event.eventId}/restrictions`, {
      method: 'POST',
      user: organizer,
      body: { giverId: alice.userId, receiverId: bob.userId, bidirectional: false },
    });
    assert.equal(dupRule.status, 409);

    // Delete one direction
    const ruleId = encodeURIComponent(`${alice.userId}#${bob.userId}`);
    const delRes = await invoke(`/events/${event.eventId}/restrictions/${ruleId}`, {
      method: 'DELETE',
      user: organizer,
    });
    assert.equal(delRes.status, 204);

    // Lock restrictions once DRAWN
    docClient._store.get(config.tables.events).get(event.eventId).status = 'DRAWN';
    const postDrawAdd = await invoke(`/events/${event.eventId}/restrictions`, {
      method: 'POST',
      user: organizer,
      body: { giverId: organizer.userId, receiverId: alice.userId, bidirectional: false },
    });
    assert.equal(postDrawAdd.status, 409);
  });

  it('lists events for non-participating organizers via OrganizerEventsIndex', async () => {
    const createRes = await invoke('/events', {
      method: 'POST',
      user: organizer,
      body: { name: 'Admin-Only Event', budget: 500, organizerParticipates: false },
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.data.participant, null);

    const listRes = await invoke('/events', { user: organizer });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.data.events.length, 1);
    assert.equal(listRes.data.events[0].isOrganizer, true);
    assert.equal(listRes.data.events[0].participantStatus, null);
  });

  it('marks DRAWN events COMPLETED for organizer only and strips API Gateway stage prefix', async () => {
    const createRes = await invoke('/events', {
      method: 'POST',
      user: organizer,
      body: { name: 'Completable Event', budget: 500 },
    });
    const { event } = createRes.data;

    // Cannot complete while OPEN
    const premature = await invoke(`/events/${event.eventId}/complete`, {
      method: 'POST',
      user: organizer,
    });
    assert.equal(premature.status, 409);

    // Move to DRAWN
    docClient._store.get(config.tables.events).get(event.eventId).status = 'DRAWN';

    // Non-organizer rejected
    const forbidden = await invoke(`/events/${event.eventId}/complete`, {
      method: 'POST',
      user: alice,
    });
    assert.equal(forbidden.status, 403);

    // Organizer succeeds
    const done = await invoke(`/events/${event.eventId}/complete`, {
      method: 'POST',
      user: organizer,
    });
    assert.equal(done.status, 200);
    assert.equal(done.data.event.status, 'COMPLETED');

    // Verify stage-prefix stripping on /dev/events via createLambdaHandler
    const stageHandler = createLambdaHandler(() => createCoreApp({ config, docClient }));
    const stageRes = await stageHandler(
      {
        version: '2.0',
        rawPath: '/dev/events',
        rawQueryString: '',
        headers: { 'content-type': 'application/json' },
        requestContext: {
          stage: 'dev',
          http: { method: 'GET', path: '/dev/events', protocol: 'HTTP/1.1', sourceIp: '127.0.0.1' },
          authorizer: { jwt: { claims: { sub: organizer.userId, email: organizer.email } } },
        },
      },
      {}
    );
    assert.equal(stageRes.statusCode, 200);
    const parsed = JSON.parse(stageRes.body);
    assert.equal(parsed.events.length, 1);
  });
});
