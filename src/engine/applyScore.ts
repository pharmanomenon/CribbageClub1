import type { GameState, Seat } from "./types";

/**
 * The ONE place scores[seat] is mutated. (CLAUDE.md INV-15)
 * Snapshots previousScores[seat] = scores[seat] before applying the increment.
 * Clamps at 121 and sets winner + transitions to "complete" if crossed.
 */
export function bumpScore(
  state: GameState,
  seat: Seat,
  points: number,
): { state: GameState; newScore: number } {
  if (points <= 0) {
    return { state, newScore: state.scores[seat] };
  }
  const previousScores = {
    player_one: state.previousScores.player_one,
    player_two: state.previousScores.player_two,
  };
  previousScores[seat] = state.scores[seat];

  const raw = state.scores[seat] + points;
  const clamped = Math.min(121, raw);
  const scores = {
    player_one: state.scores.player_one,
    player_two: state.scores.player_two,
  };
  scores[seat] = clamped;

  const winner = clamped >= 121 ? seat : state.winner;
  const phase = winner ? "complete" : state.phase;

  return {
    state: { ...state, scores, previousScores, winner, phase },
    newScore: clamped,
  };
}
