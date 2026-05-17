import { describe, it, expect } from "vitest";
import { createGame, reduce, replay } from "../reduce";
import { chooseRandomLegalMove } from "../ai";
import { makeRng } from "../rng";
import { assertInvariants } from "../invariants";
import type { GameState, Move, Seat } from "../types";

/**
 * THE PROPERTY TEST (CLAUDE.md §6.2 / README §5.7)
 *
 * Simulate 2000 complete games, each driven by a random-legal chooser.
 * Asserts:
 *   1. never throws
 *   2. every reduce returns within a bounded step count
 *   3. reaches phase === "complete" with a winner
 *   4. assertInvariants holds at every intermediate step
 *   5. replay-stable
 *
 * The freeze class is structurally impossible if this stays green.
 */

const NUM_GAMES = Number(process.env.PROPERTY_GAMES ?? 2000);
const MAX_MOVES_PER_GAME = 2000;

function runOneGame(gameSeed: number, moveSeed: number): { state: GameState; moves: Move[] } {
  const dealer: Seat = (gameSeed & 1) === 0 ? "player_one" : "player_two";
  let state = createGame({ seed: gameSeed, dealer });
  const moves: Move[] = [];
  const rng = makeRng(moveSeed);
  let moveCount = 0;

  while (state.phase !== "complete") {
    moveCount++;
    if (moveCount > MAX_MOVES_PER_GAME) {
      throw new Error(`game ${gameSeed} exceeded max moves (${moveCount})`);
    }
    const move = chooseRandomLegalMove(state, rng);
    const out = reduce(state, move);
    if (!out.ok) {
      throw new Error(
        `game ${gameSeed} rejected ${move.type} (${out.reason}) at phase ${state.phase}`,
      );
    }
    state = out.state;
    assertInvariants(state);
    moves.push(move);
  }

  return { state, moves };
}

describe("property test: random-legal play (CLAUDE.md §6.2)", () => {
  it(
    `${NUM_GAMES} games never freeze and reach completion`,
    () => {
      for (let i = 0; i < NUM_GAMES; i++) {
        const seed = (i * 2654435761) >>> 0;
        const moveSeed = ((i + 1) * 16807) >>> 0;
        const { state, moves } = runOneGame(seed, moveSeed);
        expect(state.phase).toBe("complete");
        expect(state.winner).not.toBeNull();
        expect([state.scores.player_one, state.scores.player_two].some((s) => s >= 121)).toBe(true);

        // Replay stability: fold the move list through a fresh createGame.
        const dealer: Seat = (seed & 1) === 0 ? "player_one" : "player_two";
        const replayed = replay({ seed, dealer, moves });
        expect(replayed.scores).toEqual(state.scores);
        expect(replayed.previousScores).toEqual(state.previousScores);
        expect(replayed.winner).toBe(state.winner);
      }
    },
    60_000,
  );
});
