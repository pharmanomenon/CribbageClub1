import type {
  CardId,
  GameEvent,
  GameState,
  PeggingScore,
  PeggingScoreKind,
  Seat,
} from "./types";
import { otherSeat } from "./types";
import { cardFromId, cardValue } from "./deck";
import { bumpScore } from "./applyScore";

/** Pegging score awarded by playing `card` onto `pile` (after the play). */
export function peggingScoreForPlay(
  pile: readonly { seat: Seat; card: CardId }[],
  card: CardId,
  runningTotalAfter: number,
): PeggingScore {
  const components: { kind: PeggingScoreKind; points: number; length?: number }[] = [];

  if (runningTotalAfter === 15) {
    components.push({ kind: "fifteen", points: 2 });
  }
  if (runningTotalAfter === 31) {
    components.push({ kind: "thirty_one", points: 2 });
  }

  // Pairs / triples / quads — walk back from the new card while ranks match.
  const newCard = cardFromId(card);
  let matching = 1;
  for (let i = pile.length - 1; i >= 0; i--) {
    if (cardFromId(pile[i]!.card).rankIndex === newCard.rankIndex) {
      matching++;
    } else {
      break;
    }
  }
  if (matching === 2) components.push({ kind: "pair", points: 2 });
  else if (matching === 3) components.push({ kind: "pair_royal", points: 6 });
  else if (matching === 4) components.push({ kind: "double_pair_royal", points: 12 });

  // Runs — longest tail (incl. the new card) that forms a run of consecutive
  // ranks (any order); minimum length 3.
  const tailCards: CardId[] = [];
  for (let i = pile.length - 1; i >= 0; i--) tailCards.unshift(pile[i]!.card);
  tailCards.push(card);

  let bestRun = 0;
  // Try every starting index in the tail; the run must end at the new card.
  for (let start = 0; start <= tailCards.length - 3; start++) {
    const slice = tailCards.slice(start);
    if (isRun(slice)) {
      if (slice.length > bestRun) bestRun = slice.length;
    }
  }
  if (bestRun >= 3) {
    components.push({ kind: "run", points: bestRun, length: bestRun });
  }

  const total = components.reduce((s, c) => s + c.points, 0);
  return { total, components };
}

function isRun(cards: readonly CardId[]): boolean {
  if (cards.length < 3) return false;
  const ranks = cards.map((id) => cardFromId(id).rankIndex);
  const sorted = ranks.slice().sort((a, b) => a - b);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i]! !== sorted[i - 1]! + 1) return false;
  }
  // No duplicate ranks allowed in a pegging run.
  return new Set(sorted).size === sorted.length;
}

// ---------------------------------------------------------------------------
// advancePegging — the ONE place pegging turn order resolves. (INV-3)
// Post-condition: when this returns with phase === "pegging", state.turn
// holds a card that fits under 31. The illegal state is unrepresentable.
// ---------------------------------------------------------------------------

export interface PeggingAdvance {
  state: GameState;
  events: GameEvent[];
}

export function advancePegging(initial: GameState): PeggingAdvance {
  let state = initial;
  const events: GameEvent[] = [];

  // The loop terminates: each iteration either ends a sub-pile (strict
  // progress: pile shrinks to 0 and one card is permanently consumed) or
  // flips the turn (bounded by 2). A guard cap is therefore not needed
  // structurally — but as a belt-and-braces check we cap at hand-card count.
  let iterations = 0;
  const maxIterations = state.hands.player_one.length + state.hands.player_two.length + 4;

  while (iterations++ < maxIterations) {
    if (state.phase !== "pegging") return { state, events };

    const noCardsLeft =
      state.hands.player_one.length === 0 && state.hands.player_two.length === 0;
    const noOneCanPlay =
      !canSeatPlay(state, "player_one") && !canSeatPlay(state, "player_two");

    if (noCardsLeft || (state.pegging.runningTotal === 31) || noOneCanPlay) {
      // Sub-pile ends. Award last-card / 31 to whoever laid the most recent card.
      const sub = endSubPile(state);
      state = sub.state;
      events.push(...sub.events);

      if (state.phase !== "pegging") return { state, events };
      // After end-of-sub-pile, lead passes to the seat that did NOT lay the
      // last card. If that seat is out of cards, the other seat leads.
      continue;
    }

    if (canSeatPlay(state, state.turn)) {
      // Resting state — the only one — and the post-condition holds.
      return { state, events };
    }

    // The turn-holder can't play but the sub-pile is alive (other seat can).
    // Auto-advance (engine "Go").
    state = { ...state, turn: otherSeat(state.turn) };
  }

  return { state, events };
}

/** Does `seat` have any card that fits under (31 - runningTotal)? */
export function canSeatPlay(state: GameState, seat: Seat): boolean {
  const headroom = 31 - state.pegging.runningTotal;
  return state.hands[seat].some((id) => cardValue(id) <= headroom);
}

/** Returns the seat's legal pegging cards (those whose value fits). */
export function legalPlays(state: GameState, seat: Seat): CardId[] {
  const headroom = 31 - state.pegging.runningTotal;
  return state.hands[seat].filter((id) => cardValue(id) <= headroom);
}

function endSubPile(state: GameState): PeggingAdvance {
  const events: GameEvent[] = [];
  const lastPlayer = state.pegging.lastToPlay;

  // Last-card / 31 award. If runningTotal hit 31 we already awarded those 2
  // when the card was played; here we award the last-card-of-the-sub-pile
  // bonus (= 1), EXCEPT when the sub-pile ended at exactly 31 (the 2-point
  // 31 already covers it; there is no additional last-card point).
  let lastCardPoints = 0;
  if (lastPlayer && state.pegging.runningTotal !== 31 && state.pegging.pile.length > 0) {
    lastCardPoints = 1;
    const { state: next } = bumpScore(state, lastPlayer, lastCardPoints);
    state = next;
  }

  events.push({
    type: "sub_pile_complete",
    lastPlayer: lastPlayer ?? null,
    lastCardPoints,
  });

  // If someone won by that 1 point, transition to complete.
  if (state.winner) {
    return { state: { ...state, phase: "complete" }, events };
  }

  const allEmpty =
    state.hands.player_one.length === 0 && state.hands.player_two.length === 0;
  if (allEmpty) {
    // End of pegging; transition to show_pone.
    return {
      state: {
        ...state,
        phase: "show_pone",
        pegging: { pile: [], runningTotal: 0, lastToPlay: null },
      },
      events,
    };
  }

  // Clear the sub-pile; lead passes to the seat that did NOT lay the last card.
  let lead: Seat;
  if (lastPlayer) {
    const other = otherSeat(lastPlayer);
    lead = state.hands[other].length > 0 ? other : lastPlayer;
  } else {
    lead = state.turn;
  }

  return {
    state: {
      ...state,
      turn: lead,
      pegging: { pile: [], runningTotal: 0, lastToPlay: null },
    },
    events,
  };
}
