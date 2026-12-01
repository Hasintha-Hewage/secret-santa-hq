import crypto from "crypto";

export interface ExclusionEdge {
  a: string;
  b: string;
  mutual?: boolean;
}

export interface ShuffleResult {
  assignments: Map<string, string>;
  avoidedTwoCycles: boolean;
}

function cryptoShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Computes a cryptographically random valid Secret Santa derangement:
 * - No participant is assigned to themselves.
 * - Every participant gives to exactly 1 person and receives from exactly 1 person.
 * - Respects all optional exclusion ("do not pair") constraints.
 * - For N >= 4, tries to avoid 2-person mutual loops (A <-> B) first for more suspense,
 *   gracefully falling back to allowing 2-cycles if tight exclusion rules require them.
 */
export function computeSecretSantaAssignments(
  participantIds: string[],
  exclusions: ExclusionEdge[] = []
): ShuffleResult {
  const uniqueIds = Array.from(new Set(participantIds));
  const n = uniqueIds.length;

  if (n < 3) {
    throw new Error("At least 3 participants are required to shuffle Secret Santa.");
  }

  // Build forbidden set: "giverId::receiverId"
  const forbidden = new Set<string>();
  for (const id of uniqueIds) {
    forbidden.add(`${id}::${id}`);
  }
  for (const rule of exclusions) {
    forbidden.add(`${rule.a}::${rule.b}`);
    if (rule.mutual !== false) {
      forbidden.add(`${rule.b}::${rule.a}`);
    }
  }

  // Fast path: when there are no custom exclusions, Sattolo's algorithm
  // guarantees a uniform random single cycle (derangement + no 2-cycles for N >= 3) in O(N).
  if (exclusions.length === 0) {
    const cycle = cryptoShuffle(uniqueIds);
    const assignments = new Map<string, string>();
    for (let i = 0; i < n; i++) {
      assignments.set(cycle[i], cycle[(i + 1) % n]);
    }
    return { assignments, avoidedTwoCycles: true };
  }

  // Build allowed receivers for each giver
  const allowed = new Map<string, string[]>();
  const incomingCount = new Map<string, number>();
  for (const id of uniqueIds) {
    incomingCount.set(id, 0);
  }

  for (const giver of uniqueIds) {
    const candidates = uniqueIds.filter(
      (receiver) => !forbidden.has(`${giver}::${receiver}`)
    );
    if (candidates.length === 0) {
      throw new Error(
        "Impossible exclusion rules: at least one participant has no eligible recipients left."
      );
    }
    allowed.set(giver, candidates);
    for (const c of candidates) {
      incomingCount.set(c, (incomingCount.get(c) ?? 0) + 1);
    }
  }

  for (const [, count] of incomingCount) {
    if (count === 0) {
      throw new Error(
        "Impossible exclusion rules: at least one participant cannot receive a gift from anyone."
      );
    }
  }

  const solve = (avoidTwoCycles: boolean): Map<string, string> | null => {
    const assigned = new Map<string, string>();
    const usedReceivers = new Set<string>();
    const unassigned = new Set<string>(uniqueIds);
    let steps = 0;
    const MAX_STEPS = 250_000;

    function backtrack(): boolean {
      if (unassigned.size === 0) return true;
      steps++;
      if (steps > MAX_STEPS) return false;

      // Minimum Remaining Values (MRV) heuristic with random tie-breaking
      let bestGiver: string | null = null;
      let bestOptions: string[] = [];
      let minCount = Infinity;

      const remainingList = cryptoShuffle(Array.from(unassigned));
      for (const giver of remainingList) {
        const options = (allowed.get(giver) ?? []).filter((rec) => {
          if (usedReceivers.has(rec)) return false;
          if (avoidTwoCycles && assigned.get(rec) === giver) return false;
          return true;
        });

        if (options.length === 0) {
          return false; // Dead end, prune immediately
        }

        if (options.length < minCount) {
          minCount = options.length;
          bestGiver = giver;
          bestOptions = options;
          if (minCount === 1) break;
        }
      }

      if (!bestGiver) return false;

      const shuffledOptions = cryptoShuffle(bestOptions);
      unassigned.delete(bestGiver);

      for (const receiver of shuffledOptions) {
        assigned.set(bestGiver, receiver);
        usedReceivers.add(receiver);

        if (backtrack()) {
          return true;
        }

        assigned.delete(bestGiver);
        usedReceivers.delete(receiver);
      }

      unassigned.add(bestGiver);
      return false;
    }

    return backtrack() ? assigned : null;
  };

  if (n >= 4) {
    const noTwoCycles = solve(true);
    if (noTwoCycles) {
      return { assignments: noTwoCycles, avoidedTwoCycles: true };
    }
  }

  const fallback = solve(false);
  if (fallback) {
    return { assignments: fallback, avoidedTwoCycles: false };
  }

  throw new Error(
    "No valid Secret Santa pairing exists with the current 'Do Not Pair' rules. Please remove one or more exclusions and try again."
  );
}

/**
 * Generates a cryptographically secure URL-safe access token for participant magic links.
 */
export function generateAccessToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}
