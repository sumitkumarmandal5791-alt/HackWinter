'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  DrawError,
  generateDraw,
  validateAssignments,
} = require('../src/algorithms/drawAlgorithm');

function makeParticipants(count) {
  return Array.from({ length: count }, (_, i) => `user-${i + 1}`);
}

describe('drawAlgorithm - input validation', () => {
  it('rejects fewer than 3 participants', () => {
    for (const ids of [[], ['u1'], ['u1', 'u2']]) {
      assert.throws(
        () => generateDraw(ids),
        (err) => err instanceof DrawError && err.code === 'INSUFFICIENT_PARTICIPANTS'
      );
    }
  });

  it('rejects duplicate participant IDs', () => {
    assert.throws(
      () => generateDraw(['u1', 'u2', 'u1']),
      (err) => err instanceof DrawError && err.code === 'INVALID_INPUT'
    );
  });

  it('rejects malformed exclusions', () => {
    assert.throws(
      () => generateDraw(['u1', 'u2', 'u3'], [{ giverId: 'u1', receiverId: '' }]),
      (err) => err instanceof DrawError && err.code === 'INVALID_INPUT'
    );
  });
});

describe('drawAlgorithm - valid draw generation', () => {
  it('generates a single Hamiltonian cycle for 3, 5, 12, and 50 participants', () => {
    for (const n of [3, 5, 12, 50]) {
      const participants = makeParticipants(n);
      const res = generateDraw(participants);

      assert.equal(res.assignments.length, n);
      assert.equal(res.isSingleCycle, true);
      assert.equal(res.strategy, 'HAMILTONIAN_CYCLE');

      const check = validateAssignments(res.assignments, participants);
      assert.equal(check.valid, true);
      assert.equal(check.isSingleCycle, true);
      assert.equal(check.cycleCount, 1);
    }
  });

  it('respects bidirectional couple exclusions across 8 participants', () => {
    const participants = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];
    const couples = [
      ['p1', 'p2'],
      ['p3', 'p4'],
      ['p5', 'p6'],
      ['p7', 'p8'],
    ];
    const exclusions = [];
    for (const [a, b] of couples) {
      exclusions.push({ giverId: a, receiverId: b });
      exclusions.push({ giverId: b, receiverId: a });
    }

    for (let run = 0; run < 20; run++) {
      const res = generateDraw(participants, exclusions);
      const check = validateAssignments(res.assignments, participants, exclusions);
      assert.equal(check.valid, true);
      assert.equal(check.isSingleCycle, true);
    }
  });

  it('treats directional exclusions accurately (forbids A->B without forbidding B->A)', () => {
    // 3 participants: A->B forbidden, B->C forbidden, C->A forbidden.
    // Unique valid single cycle is A->C->B->A (so B->A IS allowed and required).
    const participants = ['A', 'B', 'C'];
    const exclusions = [
      { giverId: 'A', receiverId: 'B' },
      { giverId: 'B', receiverId: 'C' },
      { giverId: 'C', receiverId: 'A' },
    ];

    const res = generateDraw(participants, exclusions);
    assert.equal(res.assignmentMap.get('A'), 'C');
    assert.equal(res.assignmentMap.get('C'), 'B');
    assert.equal(res.assignmentMap.get('B'), 'A');
  });

  it('solves heavily constrained 25-participant graph via MRV backtracking fallback', () => {
    const participants = makeParticipants(25);
    // Allow only a single directed cycle + 1 extra edge per node (too sparse for random shuffle).
    const allowedEdges = new Set();
    for (let i = 0; i < participants.length; i++) {
      const u = participants[i];
      const v1 = participants[(i + 1) % participants.length];
      const v2 = participants[(i + 3) % participants.length];
      allowedEdges.add(`${u}->${v1}`);
      allowedEdges.add(`${u}->${v2}`);
    }

    const exclusions = [];
    for (const u of participants) {
      for (const v of participants) {
        if (u !== v && !allowedEdges.has(`${u}->${v}`)) {
          exclusions.push({ giverId: u, receiverId: v });
        }
      }
    }

    const res = generateDraw(participants, exclusions, { maxShuffleAttempts: 0 });
    assert.equal(res.strategy, 'HAMILTONIAN_CYCLE');
    const check = validateAssignments(res.assignments, participants, exclusions);
    assert.equal(check.valid, true);
    assert.equal(check.isSingleCycle, true);
  });

  it('falls back to valid cycle cover when constraints split participants into isolated groups', () => {
    // Two isolated 3-person groups: {A,B,C} and {D,E,F} cannot form 1 cycle,
    // but {A->B->C->A} and {D->E->F->D} is a completely valid Secret Santa draw.
    const g1 = ['A', 'B', 'C'];
    const g2 = ['D', 'E', 'F'];
    const participants = [...g1, ...g2];
    const exclusions = [];
    for (const u of g1) {
      for (const v of g2) {
        exclusions.push({ giverId: u, receiverId: v });
        exclusions.push({ giverId: v, receiverId: u });
      }
    }

    const res = generateDraw(participants, exclusions);
    assert.equal(res.strategy, 'CYCLE_COVER');
    assert.equal(res.isSingleCycle, false);
    const check = validateAssignments(res.assignments, participants, exclusions);
    assert.equal(check.valid, true);
    assert.equal(check.cycleCount, 2);
  });

  it('produces randomized draws across multiple runs', () => {
    const participants = makeParticipants(8);
    const outcomes = new Set();
    for (let i = 0; i < 10; i++) {
      const res = generateDraw(participants);
      outcomes.add(res.assignments.map((a) => `${a.giverId}:${a.receiverId}`).join('|'));
    }
    assert.ok(outcomes.size > 1, 'Expected randomized draws to vary across invocations');
  });
});

describe('drawAlgorithm - impossible constraints detection', () => {
  it('detects when a participant has zero allowed recipients', () => {
    const participants = ['A', 'B', 'C', 'D'];
    const exclusions = [
      { giverId: 'A', receiverId: 'B' },
      { giverId: 'A', receiverId: 'C' },
      { giverId: 'A', receiverId: 'D' },
    ];

    assert.throws(
      () => generateDraw(participants, exclusions),
      (err) =>
        err instanceof DrawError &&
        err.code === 'IMPOSSIBLE_CONSTRAINTS' &&
        err.details.blockedGivers.includes('A')
    );
  });

  it('detects when a participant has zero allowed givers', () => {
    const participants = ['A', 'B', 'C', 'D'];
    const exclusions = [
      { giverId: 'A', receiverId: 'D' },
      { giverId: 'B', receiverId: 'D' },
      { giverId: 'C', receiverId: 'D' },
    ];

    assert.throws(
      () => generateDraw(participants, exclusions),
      (err) =>
        err instanceof DrawError &&
        err.code === 'IMPOSSIBLE_CONSTRAINTS' &&
        err.details.unreachableReceivers.includes('D')
    );
  });

  it('detects Hall bottleneck where every individual has valid options but global match is impossible', () => {
    // A, B, C can ONLY gift D or E (2 targets for 3 givers -> impossible).
    const participants = ['A', 'B', 'C', 'D', 'E'];
    const exclusions = [];
    for (const giver of ['A', 'B', 'C']) {
      for (const receiver of ['A', 'B', 'C']) {
        if (giver !== receiver) {
          exclusions.push({ giverId: giver, receiverId: receiver });
        }
      }
    }

    assert.throws(
      () => generateDraw(participants, exclusions),
      (err) =>
        err instanceof DrawError &&
        err.code === 'IMPOSSIBLE_CONSTRAINTS' &&
        Array.isArray(err.details.blockingGivers) &&
        err.details.blockingGivers.length === 3 &&
        err.details.allowedReceivers.length === 2
    );
  });
});

describe('validateAssignments - invariant checks', () => {
  it('flags self-assignment, duplicate receivers, and excluded edges', () => {
    const participants = ['A', 'B', 'C'];
    assert.equal(
      validateAssignments(
        [
          { giverId: 'A', receiverId: 'A' },
          { giverId: 'B', receiverId: 'C' },
          { giverId: 'C', receiverId: 'B' },
        ],
        participants
      ).valid,
      false
    );

    assert.equal(
      validateAssignments(
        [
          { giverId: 'A', receiverId: 'B' },
          { giverId: 'B', receiverId: 'B' },
          { giverId: 'C', receiverId: 'A' },
        ],
        participants
      ).valid,
      false
    );

    assert.equal(
      validateAssignments(
        [
          { giverId: 'A', receiverId: 'B' },
          { giverId: 'B', receiverId: 'C' },
          { giverId: 'C', receiverId: 'A' },
        ],
        participants,
        [{ giverId: 'A', receiverId: 'B' }]
      ).valid,
      false
    );
  });
});
