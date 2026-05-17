import { describe, it, expect } from "vitest";
import { bumpScore } from "../applyScore";
import type { GameState } from "../types";

function freshState(): GameState {
  return {
    rngSeed: 1,
    handIndex: 0,
    dealer: "player_one",
    turn: "player_one",
    phase: "pegging",
    hands: { player_one: [], player_two: [] },
    keep: { player_one: [], player_two: [] },
    crib: [],
    starter: null,
    pegging: { pile: [], runningTotal: 0, lastToPlay: null },
    scores: { player_one: 50, player_two: 30 },
    previousScores: { player_one: 50, player_two: 30 },
    scoredShow: { pone: false, dealer: false, crib: false },
    winner: null,
  };
}

describe("bumpScore — the only score mutator (INV-15)", () => {
  it("snapshots previousScores[seat] before applying", () => {
    const state = freshState();
    const out = bumpScore(state, "player_one", 7);
    expect(out.state.previousScores.player_one).toBe(50);
    expect(out.state.scores.player_one).toBe(57);
  });

  it("does not touch the other seat's previousScores", () => {
    const state = freshState();
    const out = bumpScore(state, "player_one", 7);
    expect(out.state.previousScores.player_two).toBe(30);
    expect(out.state.scores.player_two).toBe(30);
  });

  it("clamps at 121 and sets winner + transitions to complete", () => {
    const state = { ...freshState(), scores: { player_one: 119, player_two: 30 }, previousScores: { player_one: 100, player_two: 30 } };
    const out = bumpScore(state, "player_one", 5);
    expect(out.state.scores.player_one).toBe(121);
    expect(out.newScore).toBe(121);
    expect(out.state.winner).toBe("player_one");
    expect(out.state.phase).toBe("complete");
  });

  it("preserves invariant previousScores[seat] ≤ scores[seat] across chained bumps", () => {
    let state = freshState();
    state = bumpScore(state, "player_one", 3).state;
    expect(state.previousScores.player_one).toBeLessThanOrEqual(state.scores.player_one);
    state = bumpScore(state, "player_one", 4).state;
    expect(state.previousScores.player_one).toBe(53); // before the second bump
    expect(state.scores.player_one).toBe(57);
  });

  it("0-point bump is a no-op (no snapshot)", () => {
    const state = freshState();
    const out = bumpScore(state, "player_one", 0);
    expect(out.state.scores.player_one).toBe(50);
    expect(out.state.previousScores.player_one).toBe(50);
  });
});
