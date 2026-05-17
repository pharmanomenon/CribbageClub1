import type { CardId, ScoringComponent, ScoringResult } from "./types";
import { cardFromId } from "./deck";

// ---------------------------------------------------------------------------
// Show scoring (end-of-hand): 4 keep cards + starter, or 4 crib + starter.
// ---------------------------------------------------------------------------

/**
 * Score a four-card hand against the starter.
 *  - `isCrib === true` enforces crib flush rules (all 5 cards must share suit).
 *  - `isCrib === false` (a real hand) allows 4-card flush in the keep alone.
 */
export function scoreShow(
  keep: readonly CardId[],
  starter: CardId,
  opts: { isCrib: boolean },
): ScoringResult {
  if (keep.length !== 4) {
    throw new Error("scoreShow expects exactly 4 keep cards");
  }
  const cards = keep.map(cardFromId);
  const starterCard = cardFromId(starter);
  const five = [...cards, starterCard];

  const components: ScoringComponent[] = [];

  // Fifteens — every subset of any size that sums to 15 scores 2.
  let fifteens = 0;
  const n = five.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) sum += five[i]!.value;
    }
    if (sum === 15) fifteens++;
  }
  if (fifteens > 0) {
    components.push({ kind: "fifteen", points: fifteens * 2 });
  }

  // Pairs / pair royal / double pair royal — by rank-index multiplicity.
  const rankCounts = new Map<number, number>();
  for (const c of five) {
    rankCounts.set(c.rankIndex, (rankCounts.get(c.rankIndex) ?? 0) + 1);
  }
  for (const count of rankCounts.values()) {
    if (count === 2) components.push({ kind: "pair", points: 2 });
    else if (count === 3) components.push({ kind: "pair_royal", points: 6 });
    else if (count === 4) components.push({ kind: "double_pair_royal", points: 12 });
  }

  // Runs — longest run of consecutive ranks, multiplied by duplicates.
  const runResult = scoreRuns(five.map((c) => c.rankIndex));
  if (runResult) components.push(runResult);

  // Flush — hand: 4-card flush in keep scores 4; if starter matches too, 5.
  //         crib: must be 5-card flush (all four keep + starter same suit) for 5.
  const keepSuit = cards[0]!.suit;
  const allKeepSame = cards.every((c) => c.suit === keepSuit);
  if (allKeepSame) {
    if (starterCard.suit === keepSuit) {
      components.push({ kind: "flush", length: 5, points: 5 });
    } else if (!opts.isCrib) {
      components.push({ kind: "flush", length: 4, points: 4 });
    }
  }

  // Nobs — Jack in the keep that matches the starter's suit.
  for (const c of cards) {
    if (c.rank === "J" && c.suit === starterCard.suit) {
      components.push({ kind: "nobs", points: 1 });
      break;
    }
  }

  const total = components.reduce((s, c) => s + c.points, 0);
  return { total, components };
}

/** Find the longest set of consecutive ranks of length ≥3 and its multiplicity. */
function scoreRuns(ranks: number[]): ScoringComponent | null {
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const uniques = Array.from(counts.keys()).sort((a, b) => a - b);

  let bestLength = 0;
  let bestStart = -1;
  let i = 0;
  while (i < uniques.length) {
    let j = i;
    while (j + 1 < uniques.length && uniques[j + 1]! === uniques[j]! + 1) j++;
    const length = j - i + 1;
    if (length >= 3 && length > bestLength) {
      bestLength = length;
      bestStart = i;
    }
    i = j + 1;
  }
  if (bestLength < 3) return null;

  // Multiplicity = product of count[rank] for each rank in the run.
  let multiplicity = 1;
  for (let k = 0; k < bestLength; k++) {
    multiplicity *= counts.get(uniques[bestStart + k]!)!;
  }
  return {
    kind: "run",
    length: bestLength,
    multiplicity,
    points: bestLength * multiplicity,
  };
}

// ---------------------------------------------------------------------------
// His-heels — dealer scores 2 when the starter is a Jack.
// ---------------------------------------------------------------------------

export function scoreHisHeels(starter: CardId): number {
  return cardFromId(starter).rank === "J" ? 2 : 0;
}
