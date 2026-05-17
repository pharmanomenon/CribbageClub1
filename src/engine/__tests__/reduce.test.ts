import { describe, it, expect } from "vitest";
import { createGame, reduce } from "../reduce";
import type { CardId } from "../types";

describe("createGame", () => {
  it("is deterministic for a given seed/dealer", () => {
    const a = createGame({ seed: 42, dealer: "player_one" });
    const b = createGame({ seed: 42, dealer: "player_one" });
    expect(a).toEqual(b);
  });

  it("deals two distinct 6-card hands; both pone and dealer cards disjoint", () => {
    const g = createGame({ seed: 7, dealer: "player_one" });
    expect(g.hands.player_one).toHaveLength(6);
    expect(g.hands.player_two).toHaveLength(6);
    const all = new Set<CardId>([...g.hands.player_one, ...g.hands.player_two]);
    expect(all.size).toBe(12);
    expect(g.phase).toBe("discard");
    expect(g.scores).toEqual({ player_one: 0, player_two: 0 });
    expect(g.previousScores).toEqual({ player_one: 0, player_two: 0 });
  });
});

describe("reduce: rejections", () => {
  const game = createGame({ seed: 13, dealer: "player_one" });

  it("rejects discard with duplicate cards", () => {
    const c = game.hands.player_two[0]!;
    const r = reduce(game, { type: "discard", seat: "player_two", cards: [c, c] });
    expect(r.ok).toBe(false);
  });

  it("rejects discard with card not in hand", () => {
    const r = reduce(game, {
      type: "discard",
      seat: "player_two",
      cards: [0, 1],
    });
    // Possible the cards happen to be in hand; pick clearly out-of-hand pair.
    const inHand = new Set(game.hands.player_two);
    const outA = Array.from({ length: 52 }, (_, i) => i).find((i) => !inHand.has(i))!;
    const outB = Array.from({ length: 52 }, (_, i) => i).find(
      (i) => !inHand.has(i) && i !== outA,
    )!;
    const r2 = reduce(game, {
      type: "discard",
      seat: "player_two",
      cards: [outA, outB],
    });
    expect(r2.ok).toBe(false);
    // First call may legitimately succeed if 0 and 1 are both in hand.
    void r;
  });

  it("rejects play in wrong phase", () => {
    const r = reduce(game, {
      type: "play",
      seat: "player_one",
      card: game.hands.player_one[0]!,
    });
    expect(r.ok).toBe(false);
  });
});

describe("reduce: say_go ceremony is a no-op on state (INV-3)", () => {
  it("say_go from any valid pegging state returns state unchanged + emits a go event", () => {
    // The pegging post-condition (state.turn always has a legal play) means a
    // valid intermediate state never has the turn-holder unable to play; the
    // engine has auto-advanced. say_go is purely UI ceremony — accept always
    // when in pegging phase and return state unchanged.
    const fresh = createGame({ seed: 100, dealer: "player_two" });
    // Walk through discards and cut to reach pegging legitimately.
    const d1 = reduce(fresh, {
      type: "discard",
      seat: "player_one",
      cards: [fresh.hands.player_one[0]!, fresh.hands.player_one[1]!],
    });
    expect(d1.ok).toBe(true);
    const after1 = d1.ok ? d1.state : fresh;
    const d2 = reduce(after1, {
      type: "discard",
      seat: "player_two",
      cards: [after1.hands.player_two[0]!, after1.hands.player_two[1]!],
    });
    expect(d2.ok).toBe(true);
    const afterDiscards = d2.ok ? d2.state : after1;
    const c = reduce(afterDiscards, { type: "cut", seat: otherDealer(afterDiscards.dealer) });
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    const pegging = c.state;

    const r = reduce(pegging, { type: "say_go", seat: pegging.turn });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state).toBe(pegging); // identity — state unchanged
      expect(r.events[0]?.type).toBe("go");
    }
  });

  it("say_go outside pegging phase is rejected", () => {
    const fresh = createGame({ seed: 1, dealer: "player_one" });
    const r = reduce(fresh, { type: "say_go", seat: "player_one" });
    expect(r.ok).toBe(false);
  });
});

function otherDealer(d: "player_one" | "player_two"): "player_one" | "player_two" {
  return d === "player_one" ? "player_two" : "player_one";
}
