'use strict';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createCoreApp } = require('../src/handlers/coreApi');
const { createDrawApp } = require('../src/handlers/drawHandler');
const { createMyMatchApp } = require('../src/handlers/myMatchHandler');
const { createDropoutApp } = require('../src/handlers/dropoutHandler');
const { getConfig } = require('../src/config/env');
const { validateAssignments } = require('../src/algorithms/drawAlgorithm');
const { createMockDynamoClient } = require('./helpers/mockDynamoClient');
const { createLambdaInvoker } = require('./helpers/invokeLambdaApp');

describe('Milestone 6: DropoutFunction transactional & privacy integration', () => {
  let invokeCore;
  let invokeDraw;
  let invokeMatch;
  let invokeDropout;
  let docClient;
  let config;

  const organizer = { userId: 'u-org', email: 'org@example.com', name: 'Sumit' };
  const users = [
    { userId: 'u-1', email: 'u1@example.com', name: 'Alice' },
    { userId: 'u-2', email: 'u2@example.com', name: 'Bob' },
    { userId: 'u-3', email: 'u3@example.com', name: 'Charlie' },
    { userId: 'u-4', email: 'u4@example.com', name: 'Diana' },
    { userId: 'u-5', email: 'u5@example.com', name: 'Eve' },
  ];

  beforeEach(() => {
    config = getConfig({
      AWS_REGION: 'ap-southeast-2',
      APP_ENV: 'test',
      ALLOWED_ORIGIN: 'http://localhost:5173',
      ASSIGNMENTS_TABLE: 'SecretSanta-Assignments-test',
    });

    const coreConfig = { ...config, tables: { ...config.tables, assignments: null } };
    docClient = createMockDynamoClient(config.tables);

    invokeCore = createLambdaInvoker(createCoreApp({ config: coreConfig, docClient }));
    invokeDraw = createLambdaInvoker(createDrawApp({ config, docClient }));
    invokeMatch = createLambdaInvoker(createMyMatchApp({ config, docClient }));
    invokeDropout = createLambdaInvoker(createDropoutApp({ config, docClient }));
  });

  async function createDrawnEvent(participantList = users, exclusions = []) {
    const createRes = await invokeCore('/events', {
      method: 'POST',
      user: organizer,
      body: { name: 'Winter Exchange', budget: 500, organizerParticipates: false },
    });
    const event = createRes.data.event;

    for (const u of participantList) {
      await invokeCore(`/invites/${event.inviteCode}/join`, {
        method: 'POST',
        user: u,
        body: { displayName: u.name },
      });
    }

    for (const rule of exclusions) {
      await invokeCore(`/events/${event.eventId}/restrictions`, {
        method: 'POST',
        user: organizer,
        body: rule,
      });
    }

    const drawRes = await invokeDraw(`/events/${event.eventId}/draw`, {
      method: 'POST',
      user: organizer,
    });
    assert.equal(drawRes.status, 201);
    return event;
  }

  it('handles pre-draw leave cleanly and prevents duplicate drop', async () => {
    const createRes = await invokeCore('/events', {
      method: 'POST',
      user: organizer,
      body: { name: 'Open Event', budget: 500, organizerParticipates: false },
    });
    const event = createRes.data.event;

    await invokeCore(`/invites/${event.inviteCode}/join`, {
      method: 'POST',
      user: users[0],
      body: { displayName: 'Alice' },
    });

    const leaveRes = await invokeDropout(`/events/${event.eventId}/leave`, {
      method: 'POST',
      user: users[0],
    });
    assert.equal(leaveRes.status, 200);
    assert.equal(leaveRes.data.action, 'LEFT_OPEN_EVENT');

    const dupLeave = await invokeDropout(`/events/${event.eventId}/leave`, {
      method: 'POST',
      user: users[0],
    });
    assert.equal(dupLeave.status, 409);
    assert.equal(dupLeave.data.error.code, 'ALREADY_DROPPED');
  });

  it('splices post-draw dropout with minimal change, zero leaks, and valid remaining cycle', async () => {
    const event = await createDrawnEvent(users);

    // Snapshot pre-dropout matches via /my-match
    const beforeMatches = new Map();
    for (const u of users) {
      const m = await invokeMatch(`/events/${event.eventId}/my-match`, { user: u });
      assert.equal(m.status, 200);
      beforeMatches.set(u.userId, m.data.recipient.userId);
    }

    // Bob (u-2) leaves
    const leaveRes = await invokeDropout(`/events/${event.eventId}/leave`, {
      method: 'POST',
      user: users[1],
    });
    assert.equal(leaveRes.status, 200);
    assert.equal(leaveRes.data.action, 'SPLICE');
    assert.equal(leaveRes.data.affectedCount, 1);
    assert.equal(leaveRes.data.affectedUserIds, undefined);
    assert.equal(leaveRes.data.changedAssignments, undefined);

    // Dropped user can no longer call /my-match
    const droppedMatch = await invokeMatch(`/events/${event.eventId}/my-match`, { user: users[1] });
    assert.equal(droppedMatch.status, 403);

    // Remaining 4 participants form a valid cycle and 3 of 4 kept identical matches
    const remaining = users.filter((u) => u.userId !== users[1].userId);
    const afterPairs = [];
    let unchangedCount = 0;
    for (const u of remaining) {
      const m = await invokeMatch(`/events/${event.eventId}/my-match`, { user: u });
      assert.equal(m.status, 200);
      afterPairs.push({ giverId: u.userId, receiverId: m.data.recipient.userId });
      if (m.data.recipient.userId === beforeMatches.get(u.userId)) {
        unchangedCount++;
      }
    }
    assert.equal(unchangedCount, 3);
    const check = validateAssignments(
      afterPairs,
      remaining.map((u) => u.userId)
    );
    assert.equal(check.valid, true);
    assert.equal(check.isSingleCycle, true);
  });

  it('enforces organizer-only removal, confirmation gate on forced redraw, and <3 draw cancellation', async () => {
    const fourUsers = users.slice(0, 4);
    const event = await createDrawnEvent(fourUsers);

    // Non-organizer cannot remove another participant
    const forbidRemove = await invokeDropout(
      `/events/${event.eventId}/participants/${fourUsers[3].userId}`,
      { method: 'DELETE', user: fourUsers[0] }
    );
    assert.equal(forbidRemove.status, 403);

    // Overwrite AssignmentsTable with a known deterministic cycle u1->u4->u2->u3->u1
    // and add exclusions so removing u4 requires a full redraw (cannot splice or locally repair):
    // Exclusions: u1->u2, u1->u3, u3->u2, u2->u1 -> Wait: only u1->u3->u2? Let's verify:
    // Remaining {u1, u2, u3}: u1 allows only u3 (u1->u2 excluded);
    // u3 allows only u2 (u3->u1 excluded); u2 allows only u1 (u2->u3 excluded).
    // Note u1->u2, u3->u1, u2->u3 -> cycle u1->u3->u2->u1 IS valid!
    // In current cycle u1->u4->u2->u3->u1, removing u4 tries u1->u2 (blocked!),
    // relocate u3 between u1 and u2 (needs u1->u3, u3->u2, and u2->u1! Block u2->u1? Wait: if u2->u1 blocked, then no cycle u1->u3->u2->u1).
    // Instead, block u1->u2, u1->u3? Wait: if 4 remain {A, B, C, D} + X drops:
    // Tested cleanly in dropoutAlgorithm.test.js! Let's seed that 5->4 case in DB directly:
    const fiveEvent = await createDrawnEvent(users);
    const assignStore = docClient._store.get(config.tables.assignments);
    const knownCycle = [
      ['u-1', 'u-5'],
      ['u-5', 'u-2'],
      ['u-2', 'u-3'],
      ['u-3', 'u-4'],
      ['u-4', 'u-1'],
    ];
    for (const [g, r] of knownCycle) {
      assignStore.set(`${fiveEvent.eventId}#${g}`, {
        eventId: fiveEvent.eventId,
        giverId: g,
        receiverId: r,
      });
    }
    const restStore = docClient._store.get(config.tables.restrictions);
    for (const [g, r] of [
      ['u-1', 'u-2'],
      ['u-1', 'u-3'],
      ['u-4', 'u-2'],
      ['u-3', 'u-1'],
    ]) {
      restStore.set(`${fiveEvent.eventId}#${g}#${r}`, {
        eventId: fiveEvent.eventId,
        restrictionId: `${g}#${r}`,
        giverId: g,
        receiverId: r,
      });
    }

    // Without confirmRedraw, returns 409 REDRAW_REQUIRED and leaves u-5 ACTIVE
    const needConfirm = await invokeDropout(
      `/events/${fiveEvent.eventId}/participants/u-5`,
      { method: 'DELETE', user: organizer }
    );
    assert.equal(needConfirm.status, 409);
    assert.equal(needConfirm.data.error.code, 'REDRAW_REQUIRED');
    assert.equal(
      docClient._store.get(config.tables.participants).get(`${fiveEvent.eventId}#u-5`).status,
      'ACTIVE'
    );

    // Non-organizer self-leave with confirmRedraw:true still returns 409 REDRAW_REQUIRED
    const nonOrgConfirm = await invokeDropout(`/events/${fiveEvent.eventId}/leave`, {
      method: 'POST',
      user: users[4],
      body: { confirmRedraw: true },
    });
    assert.equal(nonOrgConfirm.status, 409);
    assert.equal(nonOrgConfirm.data.error.code, 'REDRAW_REQUIRED');

    // Organizer confirms full redraw
    const confirmedRedraw = await invokeDropout(
      `/events/${fiveEvent.eventId}/participants/u-5?confirmRedraw=true`,
      { method: 'DELETE', user: organizer }
    );
    assert.equal(confirmedRedraw.status, 200);
    assert.equal(confirmedRedraw.data.action, 'FULL_REDRAW');

    // Now test <3 cancellation on 3-person event
    const threeEvent = await createDrawnEvent(users.slice(0, 3));
    const cancelRes = await invokeDropout(`/events/${threeEvent.eventId}/leave`, {
      method: 'POST',
      user: users[0],
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.action, 'CANCEL_DRAW');
    assert.equal(cancelRes.data.newEventStatus, 'OPEN');

    // Assignments cleared for threeEvent and /my-match returns 409 DRAW_NOT_READY
    const matchAfterCancel = await invokeMatch(`/events/${threeEvent.eventId}/my-match`, {
      user: users[1],
    });
    assert.equal(matchAfterCancel.status, 409);
    assert.equal(matchAfterCancel.data.error.code, 'DRAW_NOT_READY');
  });

  it('allows only organizer to delete an event and removes participants, restrictions, and assignments', async () => {
    const event = await createDrawnEvent(users, [
      { giverId: 'u-1', receiverId: 'u-2', bidirectional: true },
    ]);

    // Non-organizer cannot delete
    const forbiddenRes = await invokeDropout(`/events/${event.eventId}`, {
      method: 'DELETE',
      user: users[0],
    });
    assert.equal(forbiddenRes.status, 403);
    assert.equal(forbiddenRes.data.error.code, 'FORBIDDEN');

    // Organizer deletes the event cleanly
    const delRes = await invokeDropout(`/events/${event.eventId}`, {
      method: 'DELETE',
      user: organizer,
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.data.deleted, true);
    assert.equal(delRes.data.eventId, event.eventId);

    // Event, participants, restrictions, and assignments are all removed
    assert.equal(docClient._store.get(config.tables.events).has(event.eventId), false);
    for (const u of users) {
      assert.equal(
        docClient._store.get(config.tables.participants).has(`${event.eventId}#${u.userId}`),
        false
      );
      assert.equal(
        docClient._store.get(config.tables.assignments).has(`${event.eventId}#${u.userId}`),
        false
      );
    }
    assert.equal(
      docClient._store.get(config.tables.restrictions).has(`${event.eventId}#u-1#u-2`),
      false
    );

    // Deleting again returns 404
    const notFoundRes = await invokeDropout(`/events/${event.eventId}`, {
      method: 'DELETE',
      user: organizer,
    });
    assert.equal(notFoundRes.status, 404);
  });
});
