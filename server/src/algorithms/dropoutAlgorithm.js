'use strict';

const {
  DrawError,
  buildAllowedGraph,
  generateDraw,
  validateAssignments,
  secureShuffle,
} = require('./drawAlgorithm');

/**
 * Normalize an assignment array or Map into a Map<giverId, receiverId>.
 * @param {Map<string, string> | Array<{giverId: string, receiverId: string}>} assignments
 * @returns {Map<string, string>}
 */
function toAssignmentMap(assignments) {
  if (assignments instanceof Map) {
    return new Map(assignments);
  }
  if (Array.isArray(assignments)) {
    const map = new Map();
    for (const pair of assignments) {
      if (
        !pair ||
        typeof pair.giverId !== 'string' ||
        pair.giverId.trim() === '' ||
        typeof pair.receiverId !== 'string' ||
        pair.receiverId.trim() === ''
      ) {
        throw new DrawError(
          'INVALID_INPUT',
          'Each current assignment must have non-empty string giverId and receiverId.'
        );
      }
      if (map.has(pair.giverId)) {
        throw new DrawError(
          'INVALID_INPUT',
          `Duplicate giver in current assignments: ${pair.giverId}`
        );
      }
      map.set(pair.giverId, pair.receiverId);
    }
    return map;
  }
  throw new DrawError('INVALID_INPUT', 'currentAssignments must be a Map or Array.');
}

/**
 * Check whether every cycle in the assignment map has length >= minCycleLength.
 * @param {Map<string, string>} assignmentMap
 * @param {number} minCycleLength
 * @returns {boolean}
 */
function hasMinCycleLength(assignmentMap, minCycleLength) {
  const visited = new Set();
  for (const start of assignmentMap.keys()) {
    if (visited.has(start)) continue;
    let len = 0;
    let curr = start;
    while (!visited.has(curr)) {
      visited.add(curr);
      curr = assignmentMap.get(curr);
      len++;
    }
    if (len < minCycleLength) return false;
  }
  return true;
}

/**
 * Build predecessor map (receiverId -> giverId) for an assignment bijection.
 * @param {Map<string, string>} assignmentMap
 * @returns {Map<string, string>}
 */
function buildPredecessorMap(assignmentMap) {
  const pred = new Map();
  for (const [giver, receiver] of assignmentMap.entries()) {
    if (pred.has(receiver)) {
      throw new DrawError(
        'INVALID_INPUT',
        `Invalid current assignments: ${receiver} is assigned more than once.`
      );
    }
    pred.set(receiver, giver);
  }
  if (pred.size !== assignmentMap.size) {
    throw new DrawError('INVALID_INPUT', 'Current assignments do not form a complete bijection.');
  }
  return pred;
}

/**
 * Attempt a minimal local repair when direct splice (predecessor -> successor) is forbidden
 * or when droppedUserId was part of a 2-cycle (predecessor === successor).
 *
 * Strategies tried in order of minimal disruption & cycle quality:
 * 1. If predecessor === successor (2-cycle), bridge into another cycle (2 changes).
 * 2. Relocate one node `u` (`p_u -> u -> n_u`) into `predecessor -> u -> successor`, `p_u -> n_u`
 *    (3 changes, preserves single Hamiltonian cycle).
 * 3. 2-edge split (`predecessor -> v`, `u -> successor`) only if all resulting cycles have length >= 3.
 *
 * @param {Map<string, string>} currentMap
 * @param {Map<string, string>} currentPred
 * @param {string} droppedUserId
 * @param {string} predecessor
 * @param {string} successor
 * @param {string[]} remainingParticipants
 * @param {Map<string, Set<string>>} allowedSet
 * @param {Array<{giverId: string, receiverId: string}>} exclusions
 * @returns {{ nextMap: Map<string, string>, strategy: string } | null}
 */
function tryLocalRepair(
  currentMap,
  currentPred,
  droppedUserId,
  predecessor,
  successor,
  remainingParticipants,
  allowedSet,
  exclusions
) {
  const candidates = secureShuffle(remainingParticipants);

  // Strategy 1: If droppedUserId was in a 2-cycle (predecessor === successor),
  // merge that singleton `predecessor` into any other cycle edge `u -> v`.
  if (predecessor === successor) {
    const singleton = predecessor;
    for (const u of candidates) {
      if (u === singleton) continue;
      const v = currentMap.get(u);
      if (v === singleton || v === droppedUserId) continue;

      if (allowedSet.get(u).has(singleton) && allowedSet.get(singleton).has(v)) {
        const nextMap = new Map(currentMap);
        nextMap.delete(droppedUserId);
        nextMap.set(u, singleton);
        nextMap.set(singleton, v);

        const check = validateAssignments(nextMap, remainingParticipants, exclusions);
        if (check.valid && hasMinCycleLength(nextMap, 3)) {
          return { nextMap, strategy: 'LOCAL_REPAIR_CYCLE_MERGE' };
        }
      }
    }
  }

  // Strategy 2: Relocate one node `u` (`p_u -> u -> n_u`) between `predecessor` and `successor`.
  // Preserves single-cycle connectivity and changes at most 3 givers.
  if (predecessor !== successor) {
    for (const u of candidates) {
      if (u === predecessor || u === successor) continue;

      const p_u = currentPred.get(u);
      const n_u = currentMap.get(u);
      if (p_u === droppedUserId || n_u === droppedUserId) continue;
      if (p_u === u || n_u === u || p_u === n_u) continue;

      // Note: if n_u === predecessor and p_u === successor (occurs when 3 remain),
      // p_u -> n_u is successor -> predecessor, which reverses the 3-cycle cleanly.
      if (
        allowedSet.get(predecessor).has(u) &&
        allowedSet.get(u).has(successor) &&
        allowedSet.get(p_u).has(n_u)
      ) {
        const nextMap = new Map(currentMap);
        nextMap.delete(droppedUserId);
        nextMap.set(predecessor, u);
        nextMap.set(u, successor);
        nextMap.set(p_u, n_u);

        const check = validateAssignments(nextMap, remainingParticipants, exclusions);
        if (check.valid && hasMinCycleLength(nextMap, 3)) {
          return { nextMap, strategy: 'LOCAL_REPAIR_RELOCATE' };
        }
      }
    }

    // Strategy 3: 2-edge repair (`predecessor -> v`, `u -> successor`) when no 1-node relocation works,
    // allowed only if every resulting cycle still has length >= 3 (no 2-person mutual pairs).
    for (const u of candidates) {
      if (u === predecessor || u === successor) continue;
      const v = currentMap.get(u);
      if (v === droppedUserId || v === predecessor || v === successor || v === u) continue;

      if (allowedSet.get(predecessor).has(v) && allowedSet.get(u).has(successor)) {
        const nextMap = new Map(currentMap);
        nextMap.delete(droppedUserId);
        nextMap.set(predecessor, v);
        nextMap.set(u, successor);

        const check = validateAssignments(nextMap, remainingParticipants, exclusions);
        if (check.valid && hasMinCycleLength(nextMap, 3)) {
          return { nextMap, strategy: 'LOCAL_REPAIR_2_EDGE' };
        }
      }
    }
  }

  return null;
}

/**
 * Compute exact changed assignments between the previous map and next map.
 * @param {Map<string, string>} prevMap
 * @param {Map<string, string>} nextMap
 * @param {string[]} remainingParticipants
 * @returns {Array<{giverId: string, receiverId: string}>}
 */
function diffAssignments(prevMap, nextMap, remainingParticipants) {
  const changed = [];
  for (const giverId of remainingParticipants) {
    const nextReceiver = nextMap.get(giverId);
    if (prevMap.get(giverId) !== nextReceiver) {
      changed.push({ giverId, receiverId: nextReceiver });
    }
  }
  return changed;
}

/**
 * Format Map<giverId, receiverId> as deterministic array matching participant order.
 * @param {Map<string, string>} assignmentMap
 * @param {string[]} participants
 * @returns {Array<{giverId: string, receiverId: string}>}
 */
function formatAssignments(assignmentMap, participants) {
  return participants.map((giverId) => ({
    giverId,
    receiverId: assignmentMap.get(giverId),
  }));
}

/**
 * Handle a participant dropping out after a draw has been generated.
 * Minimizes changes to unaffected participants and never returns invalid assignments.
 *
 * @param {Map<string, string> | Array<{giverId: string, receiverId: string}>} currentAssignments
 * @param {string} droppedUserId
 * @param {Array<{giverId: string, receiverId: string}>} [exclusions]
 * @param {{ confirmRedraw?: boolean }} [options]
 * @returns {{
 *   action: 'CANCEL_DRAW' | 'SPLICE' | 'LOCAL_REPAIR' | 'REDRAW_REQUIRED' | 'FULL_REDRAW',
 *   strategy: string,
 *   remainingParticipants: string[],
 *   removedGiverIds: string[],
 *   changedAssignments: Array<{giverId: string, receiverId: string}>,
 *   nextAssignments: Array<{giverId: string, receiverId: string}>,
 *   affectedUserIds: string[],
 *   newEventStatus: 'OPEN' | 'DRAWN'
 * }}
 */
function handleDropout(currentAssignments, droppedUserId, exclusions = [], options = {}) {
  if (typeof droppedUserId !== 'string' || droppedUserId.trim() === '') {
    throw new DrawError('INVALID_INPUT', 'droppedUserId must be a non-empty string.');
  }

  const currentMap = toAssignmentMap(currentAssignments);
  if (!currentMap.has(droppedUserId)) {
    throw new DrawError(
      'PARTICIPANT_NOT_IN_DRAW',
      `Participant ${droppedUserId} is not part of the current assignments.`
    );
  }

  const currentPred = buildPredecessorMap(currentMap);
  const allParticipants = Array.from(currentMap.keys());
  const remainingParticipants = allParticipants.filter((id) => id !== droppedUserId);

  // 1) Fewer than 3 participants left -> cancel draw and reopen event.
  if (remainingParticipants.length < 3) {
    return {
      action: 'CANCEL_DRAW',
      strategy: 'CANCEL_DRAW',
      remainingParticipants,
      removedGiverIds: allParticipants,
      changedAssignments: [],
      nextAssignments: [],
      affectedUserIds: remainingParticipants,
      newEventStatus: 'OPEN',
    };
  }

  const predecessor = currentPred.get(droppedUserId);
  const successor = currentMap.get(droppedUserId);

  const { allowedSet } = buildAllowedGraph(remainingParticipants, exclusions);

  // 2) Direct splice: predecessor -> successor if allowed and not a self-loop.
  if (predecessor !== successor && allowedSet.get(predecessor).has(successor)) {
    const nextMap = new Map(currentMap);
    nextMap.delete(droppedUserId);
    nextMap.set(predecessor, successor);

    const check = validateAssignments(nextMap, remainingParticipants, exclusions);
    if (check.valid) {
      const changedAssignments = diffAssignments(currentMap, nextMap, remainingParticipants);
      return {
        action: 'SPLICE',
        strategy: 'DIRECT_SPLICE',
        remainingParticipants,
        removedGiverIds: [droppedUserId],
        changedAssignments,
        nextAssignments: formatAssignments(nextMap, remainingParticipants),
        affectedUserIds: changedAssignments.map((c) => c.giverId),
        newEventStatus: 'DRAWN',
      };
    }
  }

  // 3) Minimal local repair without full redraw.
  const repaired = tryLocalRepair(
    currentMap,
    currentPred,
    droppedUserId,
    predecessor,
    successor,
    remainingParticipants,
    allowedSet,
    exclusions
  );

  if (repaired) {
    const changedAssignments = diffAssignments(currentMap, repaired.nextMap, remainingParticipants);
    return {
      action: 'LOCAL_REPAIR',
      strategy: repaired.strategy,
      remainingParticipants,
      removedGiverIds: [droppedUserId],
      changedAssignments,
      nextAssignments: formatAssignments(repaired.nextMap, remainingParticipants),
      affectedUserIds: changedAssignments.map((c) => c.giverId),
      newEventStatus: 'DRAWN',
    };
  }

  // 4) Local repair impossible -> check whether full redraw is feasible first.
  const fullDraw = generateDraw(remainingParticipants, exclusions);

  if (!options.confirmRedraw) {
    return {
      action: 'REDRAW_REQUIRED',
      strategy: 'REDRAW_REQUIRED',
      remainingParticipants,
      removedGiverIds: [],
      changedAssignments: [],
      nextAssignments: [],
      affectedUserIds: remainingParticipants,
      newEventStatus: 'DRAWN',
    };
  }

  const changedAssignments = diffAssignments(currentMap, fullDraw.assignmentMap, remainingParticipants);
  return {
    action: 'FULL_REDRAW',
    strategy: `FULL_REDRAW_${fullDraw.strategy}`,
    remainingParticipants,
    removedGiverIds: [droppedUserId],
    changedAssignments,
    nextAssignments: fullDraw.assignments,
    affectedUserIds: remainingParticipants,
    newEventStatus: 'DRAWN',
  };
}

module.exports = {
  handleDropout,
};
