'use strict';

const crypto = require('node:crypto');

/**
 * Custom error thrown for invalid draw inputs or unsatisfiable constraints.
 */
class DrawError extends Error {
  /**
   * @param {string} code - Machine-readable error code
   * @param {string} message - Human-readable error explanation
   * @param {object} [details] - Optional structured diagnostic info
   */
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'DrawError';
    this.code = code;
    this.details = details;
  }
}

/**
 * Cryptographically secure Fisher-Yates shuffle (returns a new array).
 * @param {Array} items
 * @returns {Array}
 */
function secureShuffle(items) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Validate and normalize participant IDs and exclusion rules into an adjacency representation.
 * @param {string[]} participantIds
 * @param {Array<{giverId: string, receiverId: string}>} [exclusions]
 * @returns {{
 *   participants: string[],
 *   allowedOut: Map<string, string[]>,
 *   allowedSet: Map<string, Set<string>>,
 *   allowedInCount: Map<string, number>,
 *   excludedMap: Map<string, Set<string>>
 * }}
 */
function buildAllowedGraph(participantIds, exclusions = []) {
  if (!Array.isArray(participantIds)) {
    throw new DrawError('INVALID_INPUT', 'participantIds must be an array.');
  }
  if (!Array.isArray(exclusions)) {
    throw new DrawError('INVALID_INPUT', 'exclusions must be an array.');
  }

  const seen = new Set();
  const participants = [];
  for (const id of participantIds) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new DrawError('INVALID_INPUT', 'Each participant ID must be a non-empty string.');
    }
    if (seen.has(id)) {
      throw new DrawError('INVALID_INPUT', `Duplicate participant ID detected: ${id}`, {
        duplicateId: id,
      });
    }
    seen.add(id);
    participants.push(id);
  }

  if (participants.length < 3) {
    throw new DrawError(
      'INSUFFICIENT_PARTICIPANTS',
      'At least 3 active participants are required to run a Secret Santa draw.',
      { participantCount: participants.length }
    );
  }

  const excludedMap = new Map();
  for (const id of participants) {
    excludedMap.set(id, new Set());
  }

  for (const rule of exclusions) {
    if (
      !rule ||
      typeof rule.giverId !== 'string' ||
      rule.giverId.trim() === '' ||
      typeof rule.receiverId !== 'string' ||
      rule.receiverId.trim() === ''
    ) {
      throw new DrawError(
        'INVALID_INPUT',
        'Each exclusion must have non-empty string giverId and receiverId.'
      );
    }
    if (seen.has(rule.giverId) && seen.has(rule.receiverId) && rule.giverId !== rule.receiverId) {
      excludedMap.get(rule.giverId).add(rule.receiverId);
    }
  }

  const allowedOut = new Map();
  const allowedSet = new Map();
  const allowedInCount = new Map();
  for (const id of participants) {
    allowedInCount.set(id, 0);
  }

  for (const giver of participants) {
    const blocked = excludedMap.get(giver);
    const outList = [];
    const outSet = new Set();
    for (const receiver of participants) {
      if (receiver !== giver && !blocked.has(receiver)) {
        outList.push(receiver);
        outSet.add(receiver);
        allowedInCount.set(receiver, allowedInCount.get(receiver) + 1);
      }
    }
    allowedOut.set(giver, outList);
    allowedSet.set(giver, outSet);
  }

  return { participants, allowedOut, allowedSet, allowedInCount, excludedMap };
}

/**
 * Find a maximum bipartite matching using randomized augmenting paths.
 * If a perfect matching is impossible, computes a Hall's witness blocking set.
 * @param {string[]} participants
 * @param {Map<string, string[]>} allowedOut
 * @returns {{
 *   feasible: boolean,
 *   giverToReceiver?: Map<string, string>,
 *   blockingGivers?: string[],
 *   allowedReceiversForBlocking?: string[]
 * }}
 */
function solveBipartiteMatching(participants, allowedOut) {
  const giverOrder = secureShuffle(participants);
  const randomizedAdj = new Map();
  for (const g of participants) {
    randomizedAdj.set(g, secureShuffle(allowedOut.get(g)));
  }

  const matchReceiverToGiver = new Map();
  const matchGiverToReceiver = new Map();

  function dfs(giver, visitedReceivers) {
    for (const receiver of randomizedAdj.get(giver)) {
      if (visitedReceivers.has(receiver)) continue;
      visitedReceivers.add(receiver);

      const currentGiver = matchReceiverToGiver.get(receiver);
      if (!currentGiver || dfs(currentGiver, visitedReceivers)) {
        matchReceiverToGiver.set(receiver, giver);
        matchGiverToReceiver.set(giver, receiver);
        return true;
      }
    }
    return false;
  }

  for (const giver of giverOrder) {
    const visitedReceivers = new Set();
    if (!dfs(giver, visitedReceivers)) {
      // Compute exact Hall's witness via alternating BFS from the unmatched giver.
      const blockingGivers = new Set([giver]);
      const reachableReceivers = new Set();
      const queue = [giver];

      while (queue.length > 0) {
        const g = queue.shift();
        for (const r of allowedOut.get(g)) {
          if (!reachableReceivers.has(r)) {
            reachableReceivers.add(r);
            const matchedGiver = matchReceiverToGiver.get(r);
            if (matchedGiver && !blockingGivers.has(matchedGiver)) {
              blockingGivers.add(matchedGiver);
              queue.push(matchedGiver);
            }
          }
        }
      }

      return {
        feasible: false,
        blockingGivers: Array.from(blockingGivers),
        allowedReceiversForBlocking: Array.from(reachableReceivers),
      };
    }
  }

  return {
    feasible: true,
    giverToReceiver: matchGiverToReceiver,
  };
}

/**
 * Fast path: repeatedly shuffle participants and check if the resulting cycle respects all exclusions.
 * @param {string[]} participants
 * @param {Map<string, Set<string>>} allowedSet
 * @param {number} maxAttempts
 * @returns {Map<string, string> | null}
 */
function tryRandomCycle(participants, allowedSet, maxAttempts) {
  const n = participants.length;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const order = secureShuffle(participants);
    let valid = true;
    for (let i = 0; i < n; i++) {
      const giver = order[i];
      const receiver = order[(i + 1) % n];
      if (!allowedSet.get(giver).has(receiver)) {
        valid = false;
        break;
      }
    }
    if (valid) {
      const result = new Map();
      for (let i = 0; i < n; i++) {
        result.set(order[i], order[(i + 1) % n]);
      }
      return result;
    }
  }
  return null;
}

/**
 * Backtracking fallback with MRV (Minimum Remaining Values) heuristic and forward checking
 * to find a single Hamiltonian cycle in the allowed-edge graph.
 * @param {string[]} participants
 * @param {Map<string, string[]>} allowedOut
 * @param {Map<string, Set<string>>} allowedSet
 * @param {number} maxSteps
 * @returns {Map<string, string> | null}
 */
function findHamiltonianCycle(participants, allowedOut, allowedSet, maxSteps) {
  const n = participants.length;

  // Start at the most constrained participant to prune dead branches early.
  let minOut = Infinity;
  let constrainedPool = [];
  for (const p of participants) {
    const deg = allowedOut.get(p).length;
    if (deg < minOut) {
      minOut = deg;
      constrainedPool = [p];
    } else if (deg === minOut) {
      constrainedPool.push(p);
    }
  }
  const start = constrainedPool[crypto.randomInt(0, constrainedPool.length)];

  const visited = new Set([start]);
  const path = [start];
  let steps = 0;

  function countUnvisitedOut(node) {
    let count = 0;
    for (const nxt of allowedOut.get(node)) {
      if (!visited.has(nxt)) count++;
    }
    return count;
  }

  function hasUnvisitedDeadEnd() {
    let onlyStartCount = 0;
    for (const p of participants) {
      if (visited.has(p)) continue;
      let hasUnvisitedOut = false;
      let canCloseToStart = false;
      for (const nxt of allowedOut.get(p)) {
        if (!visited.has(nxt)) {
          hasUnvisitedOut = true;
          break;
        }
        if (nxt === start) {
          canCloseToStart = true;
        }
      }
      if (!hasUnvisitedOut) {
        if (!canCloseToStart) return true;
        onlyStartCount++;
        if (onlyStartCount > 1) return true;
      }
    }
    return false;
  }

  function dfs(current) {
    if (steps >= maxSteps) return false;
    steps++;

    if (path.length === n) {
      return allowedSet.get(current).has(start);
    }

    // Gather unvisited neighbors and order by MRV with random tie-breaking.
    const candidates = [];
    for (const nxt of allowedOut.get(current)) {
      if (!visited.has(nxt)) {
        candidates.push({
          node: nxt,
          remOut: countUnvisitedOut(nxt),
          tie: crypto.randomInt(0, 1_000_000),
        });
      }
    }

    if (candidates.length === 0) return false;

    candidates.sort((a, b) => (a.remOut !== b.remOut ? a.remOut - b.remOut : a.tie - b.tie));

    for (const { node: nextNode } of candidates) {
      visited.add(nextNode);
      path.push(nextNode);

      // Forward check: if any unvisited node is dead-ended, prune immediately.
      if (path.length === n || !hasUnvisitedDeadEnd()) {
        if (dfs(nextNode)) return true;
      }

      path.pop();
      visited.delete(nextNode);

      if (steps >= maxSteps) return false;
    }

    return false;
  }

  if (!dfs(start)) return null;

  const result = new Map();
  for (let i = 0; i < n; i++) {
    result.set(path[i], path[(i + 1) % n]);
  }
  return result;
}

/**
 * Verify that an assignment mapping satisfies every Secret Santa correctness invariant.
 * @param {Map<string, string> | Array<{giverId: string, receiverId: string}>} assignments
 * @param {string[]} participantIds
 * @param {Array<{giverId: string, receiverId: string}>} [exclusions]
 * @returns {{ valid: boolean, isSingleCycle: boolean, cycleCount: number, reason?: string }}
 */
function validateAssignments(assignments, participantIds, exclusions = []) {
  const { participants, allowedSet } = buildAllowedGraph(participantIds, exclusions);
  const participantSet = new Set(participants);

  const map = new Map();
  if (assignments instanceof Map) {
    for (const [g, r] of assignments.entries()) {
      map.set(g, r);
    }
  } else if (Array.isArray(assignments)) {
    for (const pair of assignments) {
      if (!pair || typeof pair.giverId !== 'string' || typeof pair.receiverId !== 'string') {
        return { valid: false, isSingleCycle: false, cycleCount: 0, reason: 'Malformed pair entry.' };
      }
      if (map.has(pair.giverId)) {
        return {
          valid: false,
          isSingleCycle: false,
          cycleCount: 0,
          reason: `Duplicate giver assignment for ${pair.giverId}.`,
        };
      }
      map.set(pair.giverId, pair.receiverId);
    }
  } else {
    return { valid: false, isSingleCycle: false, cycleCount: 0, reason: 'Invalid assignments type.' };
  }

  if (map.size !== participants.length) {
    return {
      valid: false,
      isSingleCycle: false,
      cycleCount: 0,
      reason: `Expected ${participants.length} assignments, got ${map.size}.`,
    };
  }

  const received = new Set();
  for (const giver of participants) {
    if (!map.has(giver)) {
      return {
        valid: false,
        isSingleCycle: false,
        cycleCount: 0,
        reason: `Missing assignment for giver ${giver}.`,
      };
    }
    const receiver = map.get(giver);
    if (!participantSet.has(receiver)) {
      return {
        valid: false,
        isSingleCycle: false,
        cycleCount: 0,
        reason: `Unknown receiver ${receiver}.`,
      };
    }
    if (giver === receiver) {
      return {
        valid: false,
        isSingleCycle: false,
        cycleCount: 0,
        reason: `Self-assignment detected for ${giver}.`,
      };
    }
    if (!allowedSet.get(giver).has(receiver)) {
      return {
        valid: false,
        isSingleCycle: false,
        cycleCount: 0,
        reason: `Exclusion rule violated: ${giver} -> ${receiver}.`,
      };
    }
    if (received.has(receiver)) {
      return {
        valid: false,
        isSingleCycle: false,
        cycleCount: 0,
        reason: `Receiver ${receiver} assigned more than once.`,
      };
    }
    received.add(receiver);
  }

  // Count cycles to report single-cycle vs cycle-cover structure.
  const visited = new Set();
  let cycleCount = 0;
  for (const start of participants) {
    if (visited.has(start)) continue;
    cycleCount++;
    let curr = start;
    while (!visited.has(curr)) {
      visited.add(curr);
      curr = map.get(curr);
    }
  }

  return {
    valid: true,
    isSingleCycle: cycleCount === 1,
    cycleCount,
  };
}

/**
 * Generate a valid Secret Santa draw.
 * Prefers a single Hamiltonian cycle (no 2-person mutual loops); falls back to a valid
 * cycle-cover (perfect matching) only if constraints disconnect the graph.
 *
 * @param {string[]} participantIds
 * @param {Array<{giverId: string, receiverId: string}>} [exclusions]
 * @param {{ maxShuffleAttempts?: number, maxBacktrackSteps?: number }} [options]
 * @returns {{
 *   assignments: Array<{giverId: string, receiverId: string}>,
 *   assignmentMap: Map<string, string>,
 *   strategy: 'HAMILTONIAN_CYCLE' | 'CYCLE_COVER',
 *   isSingleCycle: boolean
 * }}
 */
function generateDraw(participantIds, exclusions = [], options = {}) {
  const maxShuffleAttempts = options.maxShuffleAttempts ?? 1000;
  const maxBacktrackSteps = options.maxBacktrackSteps ?? 200000;

  const { participants, allowedOut, allowedSet, allowedInCount } = buildAllowedGraph(
    participantIds,
    exclusions
  );

  // Fast diagnostic for nodes with zero outgoing or zero incoming edges.
  const zeroOut = participants.filter((p) => allowedOut.get(p).length === 0);
  if (zeroOut.length > 0) {
    throw new DrawError(
      'IMPOSSIBLE_CONSTRAINTS',
      `Matching is impossible: participant(s) [${zeroOut.join(', ')}] have no allowed recipients.`,
      { blockedGivers: zeroOut }
    );
  }

  const zeroIn = participants.filter((p) => allowedInCount.get(p) === 0);
  if (zeroIn.length > 0) {
    throw new DrawError(
      'IMPOSSIBLE_CONSTRAINTS',
      `Matching is impossible: participant(s) [${zeroIn.join(', ')}] cannot receive a gift from anyone.`,
      { unreachableReceivers: zeroIn }
    );
  }

  // Polynomial-time feasibility check (proves whether ANY valid assignment exists + Hall witness).
  const matchingCheck = solveBipartiteMatching(participants, allowedOut);
  if (!matchingCheck.feasible) {
    throw new DrawError(
      'IMPOSSIBLE_CONSTRAINTS',
      `Matching is impossible: ${matchingCheck.blockingGivers.length} participant(s) [${matchingCheck.blockingGivers.join(
        ', '
      )}] collectively have only ${matchingCheck.allowedReceiversForBlocking.length} allowed recipient(s) [${matchingCheck.allowedReceiversForBlocking.join(
        ', '
      )}].`,
      {
        blockingGivers: matchingCheck.blockingGivers,
        allowedReceivers: matchingCheck.allowedReceiversForBlocking,
      }
    );
  }

  // 1) Try fast random cycle shuffle.
  let assignmentMap = tryRandomCycle(participants, allowedSet, maxShuffleAttempts);
  let strategy = 'HAMILTONIAN_CYCLE';

  // 2) Fall back to MRV backtracking for a single Hamiltonian cycle.
  if (!assignmentMap) {
    assignmentMap = findHamiltonianCycle(participants, allowedOut, allowedSet, maxBacktrackSteps);
  }

  // 3) If constraints structurally prevent a single cycle (e.g., isolated 3-person subgroups),
  //    use the randomized perfect matching (cycle cover) which is guaranteed valid.
  if (!assignmentMap) {
    assignmentMap = matchingCheck.giverToReceiver;
    strategy = 'CYCLE_COVER';
  }

  const verification = validateAssignments(assignmentMap, participants, exclusions);
  if (!verification.valid) {
    throw new DrawError(
      'INTERNAL_VALIDATION_FAILED',
      `Generated draw failed verification: ${verification.reason}`
    );
  }

  const assignments = participants.map((giverId) => ({
    giverId,
    receiverId: assignmentMap.get(giverId),
  }));

  return {
    assignments,
    assignmentMap,
    strategy,
    isSingleCycle: verification.isSingleCycle,
  };
}

module.exports = {
  DrawError,
  buildAllowedGraph,
  generateDraw,
  validateAssignments,
  secureShuffle,
};
