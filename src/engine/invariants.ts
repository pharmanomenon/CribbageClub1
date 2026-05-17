import type { GameState, Seat } from "./types";
import { SEATS } from "./types";
import { cardValue } from "./deck";
import { canSeatPlay } from "./pegging";

/**
 * Throws on the first violation. Called by reduce() in non-prod builds
 * (CLAUDE.md INV-2). Free in prod.
 */
export function assertInvariants(state: GameState): void {
  // 52-card conservation. keep[seat] is a snapshot of the 4-card show set
  // captured at end of discard; hands[seat] and the seat's pegging plays are
  // both subsets of keep[seat], so within a seat we union (not error on
  // duplicates) before checking cross-seat uniqueness.
  const all = new Set<number>();
  for (const seat of SEATS) {
    const owned = new Set<number>();
    for (const id of state.keep[seat]) owned.add(id);
    for (const id of state.hands[seat]) owned.add(id);
    for (const play of state.pegging.pile) {
      if (play.seat === seat) owned.add(play.card);
    }
    for (const id of owned) {
      if (id < 0 || id > 51) throw new Error(`invalid card id ${id} owned by ${seat}`);
      if (all.has(id)) throw new Error(`card ${id} owned by multiple seats`);
      all.add(id);
    }
  }
  for (const id of state.crib) {
    if (all.has(id)) throw new Error(`crib card ${id} owned elsewhere`);
    all.add(id);
  }
  if (state.starter !== null) {
    if (all.has(state.starter)) throw new Error(`starter ${state.starter} owned elsewhere`);
    all.add(state.starter);
  }
  if (all.size > 52) throw new Error("more than 52 cards visible");

  // Score bounds.
  for (const seat of SEATS) {
    const s = state.scores[seat];
    const p = state.previousScores[seat];
    if (s < 0 || s > 121) throw new Error(`scores[${seat}] out of range: ${s}`);
    if (p < 0 || p > 121) throw new Error(`previousScores[${seat}] out of range: ${p}`);
    if (p > s) throw new Error(`previousScores[${seat}] > scores[${seat}] (${p} > ${s})`);
  }

  // Winner iff some score >= 121.
  const maxedSeat: Seat | null =
    state.scores.player_one >= 121
      ? "player_one"
      : state.scores.player_two >= 121
        ? "player_two"
        : null;
  if (maxedSeat && state.winner !== maxedSeat) {
    throw new Error(`winner should be ${maxedSeat}, was ${state.winner}`);
  }
  if (!maxedSeat && state.winner !== null) {
    throw new Error(`winner set without 121 score`);
  }

  // runningTotal === sum(pile).
  const sum = state.pegging.pile.reduce((s, p) => s + cardValue(p.card), 0);
  if (sum !== state.pegging.runningTotal) {
    throw new Error(`runningTotal ${state.pegging.runningTotal} != sum ${sum}`);
  }

  // Pegging post-condition: turn-holder has a legal play. (INV-3)
  if (state.phase === "pegging") {
    if (state.hands[state.turn].length > 0 && !canSeatPlay(state, state.turn)) {
      throw new Error(`pegging post-condition violated for ${state.turn}`);
    }
  }
}
