import type { CardId, GameState, Move, Seat } from "./types";
import { otherSeat } from "./types";
import { cardFromId, cardValue } from "./deck";
import { canSeatPlay, legalPlays, peggingScoreForPlay } from "./pegging";
import { scoreShow } from "./scoring";
import { makeRng } from "./rng";

/**
 * Heuristic AI — Brass. Pure: given the same (state, seat, rng), produces the
 * same move. Driven by LocalTransport (CLAUDE.md INV-5 / §6.3), never by a UI
 * effect watching state.
 */
export function chooseMove(
  state: GameState,
  seat: Seat,
  rng: () => number,
): Move {
  switch (state.phase) {
    case "discard":
      return chooseDiscard(state, seat, rng);
    case "cut":
      return { type: "cut", seat };
    case "pegging":
      return choosePeggingMove(state, seat, rng);
    case "show_pone":
    case "show_dealer":
    case "show_crib":
      // Brass counts. deal_next is dispatched by the UI after the viewer
      // acks the crib overlay (so the human paces the show review).
      return { type: "count", seat };
    case "complete":
      throw new Error("no AI move in complete phase");
  }
}

function chooseDiscard(
  state: GameState,
  seat: Seat,
  rng: () => number,
): Move {
  const hand = state.hands[seat];
  const isOwnCrib = seat === state.dealer;
  const all2 = combinations(hand, 2);

  let bestKeep: { keep: CardId[]; cards: [CardId, CardId]; value: number } | null = null;

  for (const [a, b] of all2) {
    const keep = hand.filter((id) => id !== a && id !== b);
    // Estimate keep value by trying an average of starter scoring across a
    // small starter sample (the two discarded cards plus a few random others).
    const starterSample: CardId[] = [];
    const banned = new Set([a, b, ...keep]);
    let attempts = 0;
    while (starterSample.length < 6 && attempts < 50) {
      const candidate = Math.floor(rng() * 52);
      if (!banned.has(candidate)) {
        starterSample.push(candidate);
        banned.add(candidate);
      }
      attempts++;
    }
    let total = 0;
    for (const s of starterSample) {
      total += scoreShow(keep, s, { isCrib: false }).total;
    }
    const keepAvg = starterSample.length > 0 ? total / starterSample.length : 0;

    // Crib value heuristic: 5s and J go to own crib; pone holds 5s back.
    const cribFactor = isOwnCrib ? +1 : -1;
    const cribValue =
      cardValueForCrib(a) + cardValueForCrib(b);

    const value = keepAvg + cribFactor * cribValue;
    if (!bestKeep || value > bestKeep.value) {
      bestKeep = { keep, cards: [a, b], value };
    }
  }

  if (!bestKeep) {
    // Fallback: discard first two — should never happen since hand=6.
    const first = hand[0]!;
    const second = hand[1]!;
    return { type: "discard", seat, cards: [first, second] };
  }
  return { type: "discard", seat, cards: bestKeep.cards };
}

function cardValueForCrib(id: CardId): number {
  const c = cardFromId(id);
  if (c.rank === "5") return 3.0;
  if (c.rank === "J") return 1.5;
  if (c.value === 10) return 1.0;
  if (c.rank === "2" || c.rank === "3") return 0.8;
  return 0.4;
}

function choosePeggingMove(
  state: GameState,
  seat: Seat,
  rng: () => number,
): Move {
  if (!canSeatPlay(state, seat)) {
    return { type: "say_go", seat };
  }
  const legal = legalPlays(state, seat);
  let best: { card: CardId; value: number } | null = null;
  for (const card of legal) {
    const after = state.pegging.runningTotal + cardValue(card);
    const myScore = peggingScoreForPlay(state.pegging.pile, card, after).total;
    // Penalty if the play leaves a running total that opponent could hit
    // 15 or 31 on with a 10-value card.
    let danger = 0;
    if (after === 5 || after === 21) danger += 2;       // opp hits 15 / 31 w/ 10
    if (after === 6 || after === 22) danger += 1;       // opp hits 15 / 31 w/ 9
    if (after === 14 || after === 30) danger += 3;      // opp pegs on next card
    if (after === 31) danger -= 2;                       // safe
    const value = myScore - danger * 0.5 + rng() * 0.01; // tiny tiebreaker
    if (!best || value > best.value) best = { card, value };
  }
  return { type: "play", seat, card: best!.card };
}

/**
 * Returns a random LEGAL move for the seat whose turn it is.
 * Used by the property test (§6.2). Uses `rng` for determinism.
 */
export function chooseRandomLegalMove(
  state: GameState,
  rng: () => number,
): Move {
  switch (state.phase) {
    case "discard": {
      // Either seat may discard at any point (both must, eventually). Pick a
      // seat that still has 6 cards.
      const seat: Seat =
        state.hands.player_one.length === 6
          ? state.hands.player_two.length === 6
            ? rng() < 0.5
              ? "player_one"
              : "player_two"
            : "player_one"
          : "player_two";
      const hand = state.hands[seat];
      const pairs = combinations(hand, 2);
      const pick = pairs[Math.floor(rng() * pairs.length)]!;
      return { type: "discard", seat, cards: pick };
    }
    case "cut":
      return { type: "cut", seat: otherSeat(state.dealer) };
    case "pegging": {
      const seat = state.turn;
      if (!canSeatPlay(state, seat)) return { type: "say_go", seat };
      const legal = legalPlays(state, seat);
      return { type: "play", seat, card: legal[Math.floor(rng() * legal.length)]! };
    }
    case "show_pone":
      return { type: "count", seat: otherSeat(state.dealer) };
    case "show_dealer":
      return { type: "count", seat: state.dealer };
    case "show_crib":
      if (!state.scoredShow.crib) return { type: "count", seat: state.dealer };
      return { type: "deal_next" };
    case "complete":
      throw new Error("no move in complete phase");
  }
}

function combinations<T>(arr: readonly T[], k: number): [T, T][] {
  const result: [T, T][] = [];
  if (k !== 2) throw new Error("combinations: only k=2 supported");
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      result.push([arr[i]!, arr[j]!]);
    }
  }
  return result;
}

export { makeRng };
