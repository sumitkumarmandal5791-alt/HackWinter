'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { DrawError, validateAssignments } = require('../src/algorithms/drawAlgorithm');
const { handleDropout } = require('../src/algorithms/dropoutAlgorithm');

describe('dropoutAlgorithm - validation & cancellation', () => {
  it('rejects unknown droppedUserId', () => {
    const current = [
      { giverId: 'A', receiverId: 'B' },
      { giverId: 'B', receiverId: 'C' },
      { giverId: 'C', receiverId: 'A' },
    ];
    assert.throws(
      () => handleDropout(current, 'Z'),
      (err) => err instanceof DrawError && err.code === 'PARTICIPANT_NOT_IN_DRAW'
    );
  });

  it('cancels draw and reopens event when fewer than 3 participants remain', () => {
    const current = [
      { giverId: 'A', receiverId: 'B' },
      { giverId: 'B', receiverId: 'C' },
      { giverId: 'C', receiverId: 'A' },
    ];
    const res = handleDropout(current, 'B');
    assert.equal(res.action, 'CANCEL_DRAW');
    assert.equal(res.newEventStatus, 'OPEN');
    assert.deepEqual(res.remainingParticipants, ['A', 'C']);
    assert.deepEqual(res.nextAssignments, []);
  });
});

describe('dropoutAlgorithm - direct splice', () => {
  it('reconnects predecessor to successor with only 1 changed assignment', () => {
    // Cycle: Sumit -> Priya -> Rahul -> Aman -> Riya -> Sumit
    const current = [
      { giverId: 'Sumit', receiverId: 'Priya' },
      { giverId: 'Priya', receiverId: 'Rahul' },
      { giverId: 'Rahul', receiverId: 'Aman' },
      { giverId: 'Aman', receiverId: 'Riya' },
      { giverId: 'Riya', receiverId: 'Sumit' },
    ];

    const res = handleDropout(current, 'Priya');
    assert.equal(res.action, 'SPLICE');
    assert.equal(res.strategy, 'DIRECT_SPLICE');
    assert.equal(res.newEventStatus, 'DRAWN');
    assert.deepEqual(res.changedAssignments, [{ giverId: 'Sumit', receiverId: 'Rahul' }]);
    assert.deepEqual(res.affectedUserIds, ['Sumit']);

    const check = validateAssignments(res.nextAssignments, res.remainingParticipants);
    assert.equal(check.valid, true);
    assert.equal(check.isSingleCycle, true);
  });
});

describe('dropoutAlgorithm - minimal local repair', () => {
  it('uses 1-node relocation when direct splice is forbidden and preserves single cycle', () => {
    // Cycle: A -> B -> C -> D -> E -> A; B drops, A -> C is forbidden.
    const current = [
      { giverId: 'A', receiverId: 'B' },
      { giverId: 'B', receiverId: 'C' },
      { giverId: 'C', receiverId: 'D' },
      { giverId: 'D', receiverId: 'E' },
      { giverId: 'E', receiverId: 'A' },
    ];
    const exclusions = [{ giverId: 'A', receiverId: 'C' }];

    const res = handleDropout(current, 'B', exclusions);
    assert.equal(res.action, 'LOCAL_REPAIR');
    assert.equal(res.strategy, 'LOCAL_REPAIR_RELOCATE');
    assert.ok(res.changedAssignments.length <= 3);

    const check = validateAssignments(res.nextAssignments, res.remainingParticipants, exclusions);
    assert.equal(check.valid, true);
    assert.equal(check.isSingleCycle, true);
  });

  it('repairs 4->3 dropout when direct splice is forbidden by reversing the 3-cycle', () => {
    // P -> D -> S -> U -> P; D drops, P -> S forbidden -> P -> U -> S -> P
    const current = [
      { giverId: 'P', receiverId: 'D' },
      { giverId: 'D', receiverId: 'S' },
      { giverId: 'S', receiverId: 'U' },
      { giverId: 'U', receiverId: 'P' },
    ];
    const exclusions = [{ giverId: 'P', receiverId: 'S' }];

    const res = handleDropout(current, 'D', exclusions);
    assert.equal(res.action, 'LOCAL_REPAIR');
    const check = validateAssignments(res.nextAssignments, res.remainingParticipants, exclusions);
    assert.equal(check.valid, true);
    assert.equal(check.isSingleCycle, true);
  });

  it('merges remaining singleton into another cycle when a 2-cycle member drops out', () => {
    // Cycle 1: A <-> D, Cycle 2: B -> C -> E -> B; D drops.
    const current = [
      { giverId: 'A', receiverId: 'D' },
      { giverId: 'D', receiverId: 'A' },
      { giverId: 'B', receiverId: 'C' },
      { giverId: 'C', receiverId: 'E' },
      { giverId: 'E', receiverId: 'B' },
    ];

    const res = handleDropout(current, 'D');
    assert.equal(res.action, 'LOCAL_REPAIR');
    assert.equal(res.strategy, 'LOCAL_REPAIR_CYCLE_MERGE');
    assert.equal(res.changedAssignments.length, 2);

    const check = validateAssignments(res.nextAssignments, res.remainingParticipants);
    assert.equal(check.valid, true);
    assert.equal(check.isSingleCycle, true);
  });
});

describe('dropoutAlgorithm - forced redraw & impossible remainder', () => {
  it('requests organizer confirmation before full redraw when local repair cannot fix cycle', () => {
    // Cycle: A -> X -> B -> C -> D -> A (remaining: A, B, C, D).
    // Forbid A -> B, A -> C, A -> D? Wait: then A has 0 recipients.
    // Instead: forbid A -> B, A -> C (so A can ONLY gift D), AND forbid C -> B (so D cannot relocate cleanly?),
    // Wait: let's construct exact case where splice, relocate, and 2-edge all fail, yet a redraw exists:
    // Remaining: A, B, C, D.
    // Current paths: A->X->B->C->D->A (remaining edges: B->C, C->D, D->A).
    // Exclusions:
    //   A->B (blocks direct splice A->B)
    //   A->C (blocks relocating C between A and B, and blocks 2-edge A->C)
    //   D->B (blocks relocating D between A and B, and blocks 2-edge D->B)
    //   C->A (blocks relocating D because p_D=C -> n_D=A! Wait: p_D=C, n_D=A)
    // Check if full redraw exists for {A, B, C, D}:
    //   A -> D -> C -> B -> A? Wait: C->B is allowed if not excluded! Let's check:
    //   Allowed for A: {D} (since A->B, A->C excluded)
    //   Allowed for D: {C} (since D->A? No, D->A is allowed, D->B excluded)
    //   Let's check A->D->C->B->A: edges A->D, D->C, C->B, B->A (all allowed!).
    const current = [
      { giverId: 'A', receiverId: 'X' },
      { giverId: 'X', receiverId: 'B' },
      { giverId: 'B', receiverId: 'C' },
      { giverId: 'C', receiverId: 'D' },
      { giverId: 'D', receiverId: 'A' },
    ];
    const exclusions = [
      { giverId: 'A', receiverId: 'B' },
      { giverId: 'A', receiverId: 'C' },
      { giverId: 'D', receiverId: 'B' },
      { giverId: 'C', receiverId: 'A' },
    ];

    const unconfirmed = handleDropout(current, 'X', exclusions, { confirmRedraw: false });
    assert.equal(unconfirmed.action, 'REDRAW_REQUIRED');
    assert.deepEqual(unconfirmed.nextAssignments, []);

    const confirmed = handleDropout(current, 'X', exclusions, { confirmRedraw: true });
    assert.equal(confirmed.action, 'FULL_REDRAW');
    const check = validateAssignments(
      confirmed.nextAssignments,
      confirmed.remainingParticipants,
      exclusions
    );
    assert.equal(check.valid, true);
  });

  it('throws IMPOSSIBLE_CONSTRAINTS if remaining participants can no longer be matched', () => {
    // Remaining {A, B, C}, where A forbids B and C -> impossible.
    const current = [
      { giverId: 'A', receiverId: 'X' },
      { giverId: 'X', receiverId: 'B' },
      { giverId: 'B', receiverId: 'C' },
      { giverId: 'C', receiverId: 'A' },
    ];
    const exclusions = [
      { giverId: 'A', receiverId: 'B' },
      { giverId: 'A', receiverId: 'C' },
    ];

    assert.throws(
      () => handleDropout(current, 'X', exclusions, { confirmRedraw: true }),
      (err) => err instanceof DrawError && err.code === 'IMPOSSIBLE_CONSTRAINTS'
    );
  });
});
