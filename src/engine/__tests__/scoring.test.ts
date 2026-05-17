import { describe, it, expect } from "vitest";
import { scoreShow, scoreHisHeels } from "../scoring";
import { peggingScoreForPlay } from "../pegging";
import { ALL_CARDS } from "../deck";
import type { CardId, Rank, Suit } from "../types";

function id(rank: Rank, suit: Suit): CardId {
  const rankIdx = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "T", "J", "Q", "K"].indexOf(rank);
  const suitIdx = ["C", "D", "H", "S"].indexOf(suit);
  return rankIdx * 4 + suitIdx;
}

describe("scoreShow — show-phase hand scoring", () => {
  it("the perfect 29: 5C 5D 5S JH + cut 5H (J matches starter suit)", () => {
    const keep = [id("5", "C"), id("5", "D"), id("5", "S"), id("J", "H")];
    const starter = id("5", "H");
    const result = scoreShow(keep, starter, { isCrib: false });
    expect(result.total).toBe(29);
  });

  it("four 5s + 10-value starter without nobs = 28", () => {
    const keep = [id("5", "C"), id("5", "D"), id("5", "H"), id("5", "S")];
    const starter = id("J", "C"); // J in starter, no J in keep -> no nobs
    const result = scoreShow(keep, starter, { isCrib: false });
    expect(result.total).toBe(28);
  });

  it("a single fifteen scores 2", () => {
    // values 1, 3, 4, 10, 6 — only 10+4+1=15 sums to 15. No pairs, no runs.
    const keep = [id("A", "C"), id("3", "D"), id("4", "H"), id("K", "S")];
    const starter = id("6", "C");
    const result = scoreShow(keep, starter, { isCrib: false });
    const fifteens = result.components.find((c) => c.kind === "fifteen");
    expect(fifteens?.points).toBe(2);
  });

  it("pair: two 7s = 2", () => {
    const keep = [id("7", "C"), id("7", "D"), id("2", "H"), id("3", "S")];
    const starter = id("8", "C"); // 7+8=15 each, 2+3+... etc — we only check pair
    const result = scoreShow(keep, starter, { isCrib: false });
    const pair = result.components.find((c) => c.kind === "pair");
    expect(pair?.points).toBe(2);
  });

  it("pair royal: three 7s = 6", () => {
    const keep = [id("7", "C"), id("7", "D"), id("7", "H"), id("2", "S")];
    const starter = id("9", "C");
    const result = scoreShow(keep, starter, { isCrib: false });
    const royal = result.components.find((c) => c.kind === "pair_royal");
    expect(royal?.points).toBe(6);
  });

  it("double pair royal: four 7s = 12", () => {
    const keep = [id("7", "C"), id("7", "D"), id("7", "H"), id("7", "S")];
    const starter = id("3", "C");
    const result = scoreShow(keep, starter, { isCrib: false });
    const dpr = result.components.find((c) => c.kind === "double_pair_royal");
    expect(dpr?.points).toBe(12);
  });

  it("run of 3 = 3", () => {
    const keep = [id("4", "C"), id("5", "D"), id("6", "H"), id("K", "S")];
    const starter = id("9", "C");
    const result = scoreShow(keep, starter, { isCrib: false });
    const run = result.components.find((c) => c.kind === "run");
    expect(run?.points).toBe(3);
    expect(run && "length" in run ? run.length : 0).toBe(3);
  });

  it("double run of 4 (run × duplicate): 4-5-6-6-7 (length 4 × 2)", () => {
    const keep = [id("4", "C"), id("5", "D"), id("6", "H"), id("6", "S")];
    const starter = id("7", "C");
    const result = scoreShow(keep, starter, { isCrib: false });
    const run = result.components.find((c) => c.kind === "run");
    expect(run?.points).toBe(8);
  });

  it("triple run of 3: 4-5-5-5-6 = 9", () => {
    const keep = [id("4", "C"), id("5", "D"), id("5", "H"), id("5", "S")];
    const starter = id("6", "C");
    const result = scoreShow(keep, starter, { isCrib: false });
    const run = result.components.find((c) => c.kind === "run");
    // run length 3 × multiplicity 3 = 9 points
    expect(run?.points).toBe(9);
  });

  it("hand flush of 4 (4 cards same suit, starter different) = 4", () => {
    const keep = [id("2", "C"), id("4", "C"), id("7", "C"), id("9", "C")];
    const starter = id("K", "D");
    const result = scoreShow(keep, starter, { isCrib: false });
    const flush = result.components.find((c) => c.kind === "flush");
    expect(flush?.points).toBe(4);
  });

  it("hand flush of 5 = 5", () => {
    const keep = [id("2", "C"), id("4", "C"), id("7", "C"), id("9", "C")];
    const starter = id("K", "C");
    const result = scoreShow(keep, starter, { isCrib: false });
    const flush = result.components.find((c) => c.kind === "flush");
    expect(flush?.points).toBe(5);
  });

  it("crib flush of 4 (same suit but starter different) scores 0", () => {
    const keep = [id("2", "C"), id("4", "C"), id("7", "C"), id("9", "C")];
    const starter = id("K", "D");
    const result = scoreShow(keep, starter, { isCrib: true });
    const flush = result.components.find((c) => c.kind === "flush");
    expect(flush).toBeUndefined();
  });

  it("crib flush of 5 (all five same suit) = 5", () => {
    const keep = [id("2", "C"), id("4", "C"), id("7", "C"), id("9", "C")];
    const starter = id("K", "C");
    const result = scoreShow(keep, starter, { isCrib: true });
    const flush = result.components.find((c) => c.kind === "flush");
    expect(flush?.points).toBe(5);
  });

  it("nobs: J of starter's suit in keep adds 1", () => {
    const keep = [id("J", "H"), id("2", "C"), id("4", "D"), id("7", "S")];
    const starter = id("K", "H");
    const result = scoreShow(keep, starter, { isCrib: false });
    const nobs = result.components.find((c) => c.kind === "nobs");
    expect(nobs?.points).toBe(1);
  });

  it("no nobs when starter suit differs", () => {
    const keep = [id("J", "H"), id("2", "C"), id("4", "D"), id("7", "S")];
    const starter = id("K", "C");
    const result = scoreShow(keep, starter, { isCrib: false });
    const nobs = result.components.find((c) => c.kind === "nobs");
    expect(nobs).toBeUndefined();
  });
});

describe("scoreHisHeels", () => {
  it("J starter = 2", () => {
    expect(scoreHisHeels(id("J", "C"))).toBe(2);
  });
  it("non-J starter = 0", () => {
    expect(scoreHisHeels(id("5", "C"))).toBe(0);
  });
});

describe("peggingScoreForPlay", () => {
  it("pair: pile [5C], play 5D → 2", () => {
    const pile = [{ seat: "player_one" as const, card: id("5", "C") }];
    const result = peggingScoreForPlay(pile, id("5", "D"), 10);
    expect(result.total).toBe(2);
  });

  it("pair royal: pile [5C,5D], play 5H → 6", () => {
    const pile = [
      { seat: "player_one" as const, card: id("5", "C") },
      { seat: "player_two" as const, card: id("5", "D") },
    ];
    const result = peggingScoreForPlay(pile, id("5", "H"), 15);
    // 6 (royal) + 2 (fifteen) = 8 total
    const royal = result.components.find((c) => c.kind === "pair_royal");
    expect(royal?.points).toBe(6);
  });

  it("double pair royal: pile [5C,5D,5H], play 5S → 12", () => {
    const pile = [
      { seat: "player_one" as const, card: id("5", "C") },
      { seat: "player_two" as const, card: id("5", "D") },
      { seat: "player_one" as const, card: id("5", "H") },
    ];
    const result = peggingScoreForPlay(pile, id("5", "S"), 20);
    const dpr = result.components.find((c) => c.kind === "double_pair_royal");
    expect(dpr?.points).toBe(12);
  });

  it("fifteen for 2", () => {
    const pile = [{ seat: "player_one" as const, card: id("T", "C") }];
    const result = peggingScoreForPlay(pile, id("5", "D"), 15);
    const f = result.components.find((c) => c.kind === "fifteen");
    expect(f?.points).toBe(2);
  });

  it("thirty-one for 2", () => {
    const pile = [
      { seat: "player_one" as const, card: id("T", "C") },
      { seat: "player_two" as const, card: id("T", "D") },
      { seat: "player_one" as const, card: id("J", "H") },
    ];
    const result = peggingScoreForPlay(pile, id("A", "S"), 31);
    const t = result.components.find((c) => c.kind === "thirty_one");
    expect(t?.points).toBe(2);
  });

  it("run of 3 in pegging (reorderable tail)", () => {
    const pile = [
      { seat: "player_one" as const, card: id("3", "C") },
      { seat: "player_two" as const, card: id("5", "D") },
    ];
    const result = peggingScoreForPlay(pile, id("4", "H"), 12);
    const run = result.components.find((c) => c.kind === "run");
    expect(run?.points).toBe(3);
  });

  it("run of 4 in pegging", () => {
    const pile = [
      { seat: "player_one" as const, card: id("3", "C") },
      { seat: "player_two" as const, card: id("4", "D") },
      { seat: "player_one" as const, card: id("5", "H") },
    ];
    const result = peggingScoreForPlay(pile, id("6", "S"), 18);
    const run = result.components.find((c) => c.kind === "run");
    expect(run?.points).toBe(4);
  });

  it("no run when tail has a duplicate rank", () => {
    const pile = [
      { seat: "player_one" as const, card: id("3", "C") },
      { seat: "player_two" as const, card: id("3", "D") },
    ];
    const result = peggingScoreForPlay(pile, id("4", "H"), 10);
    const run = result.components.find((c) => c.kind === "run");
    expect(run).toBeUndefined();
  });
});

describe("deck sanity", () => {
  it("52 unique card ids", () => {
    expect(new Set(ALL_CARDS).size).toBe(52);
  });
});
