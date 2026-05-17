import { describe, it, expect } from "vitest";
import { narrate, cardName, type NarrationCtx } from "../narrate";
import type { GameEvent } from "@/engine/types";

const ctx: NarrationCtx = {
  viewerSeat: "player_one",
  opponentName: "Brass",
  handIndex: 2,
  dealer: "player_two",
};

const ctxYouDeal: NarrationCtx = { ...ctx, dealer: "player_one" };

// Card IDs (rankIndex * 4 + suitIndex; suits = C,D,H,S):
// 5 of Spades = 4*4 + 3 = 19
// Jack of Diamonds = 10*4 + 1 = 41
// 7 of Hearts = 6*4 + 2 = 26
// Ace of Clubs = 0
const FIVE_OF_SPADES = 19;
const JACK_OF_DIAMONDS = 41;
const SEVEN_OF_HEARTS = 26;
const ACE_OF_CLUBS = 0;

describe("cardName", () => {
  it("formats face cards in long form", () => {
    expect(cardName(JACK_OF_DIAMONDS)).toBe("Jack of diamonds");
    expect(cardName(ACE_OF_CLUBS)).toBe("Ace of clubs");
  });
  it("formats 10 as '10' not 'T'", () => {
    // 10 of Hearts: rankIndex 9, suit 2 → 9*4+2 = 38
    expect(cardName(38)).toBe("10 of hearts");
  });
});

describe("narrate — one case per GameEvent variant", () => {
  it("deal — attributes the dealer", () => {
    const e: GameEvent = { type: "deal", handIndex: 2 };
    const out = narrate(e, ctx);
    expect(out.kind).toBe("deal");
    expect(out.who).toBe("system");
    expect(out.text).toBe("Hand 3 dealt. Brass deals.");
    expect(out.handIndex).toBe(2);
  });

  it("deal — 'You deal' when viewer is dealer", () => {
    const e: GameEvent = { type: "deal", handIndex: 0 };
    const out = narrate(e, ctxYouDeal);
    expect(out.text).toBe("Hand 1 dealt. You deal.");
  });

  it("discard — viewer (you)", () => {
    const e: GameEvent = { type: "discard", seat: "player_one" };
    const out = narrate(e, ctx); // dealer is player_two, so viewer discards to dealer's crib
    expect(out.who).toBe("you");
    expect(out.text).toBe("You discarded two cards to the dealer's crib.");
  });

  it("discard — dealer discards to own crib", () => {
    const e: GameEvent = { type: "discard", seat: "player_two" };
    const out = narrate(e, ctx);
    expect(out.who).toBe("opponent");
    expect(out.text).toBe("Brass discarded two cards to their own crib.");
  });

  it("cut — no nobs", () => {
    const e: GameEvent = { type: "cut", card: SEVEN_OF_HEARTS, nobs: false };
    const out = narrate(e, ctx);
    expect(out.kind).toBe("cut");
    expect(out.who).toBe("system");
    expect(out.text).toBe("Cut: 7 of hearts.");
    expect(out.points).toBeUndefined();
  });

  it("cut — with nobs attributes 2 to the dealer", () => {
    const e: GameEvent = { type: "cut", card: JACK_OF_DIAMONDS, nobs: true };
    const out = narrate(e, ctx); // dealer is player_two (Brass)
    expect(out.text).toBe("Cut: Jack of diamonds. Nobs — Brass score 2.");
    expect(out.points).toBe(2);
    expect(out.seat).toBe("player_two");
  });

  it("play — no score", () => {
    const e: GameEvent = {
      type: "play",
      seat: "player_one",
      card: SEVEN_OF_HEARTS,
      runningTotal: 14,
      score: { total: 0, components: [] },
    };
    const out = narrate(e, ctx);
    expect(out.kind).toBe("play");
    expect(out.who).toBe("you");
    expect(out.text).toBe("You played the 7 of hearts. Pile 14.");
    expect(out.points).toBeUndefined();
  });

  it("play — with fifteen score", () => {
    const e: GameEvent = {
      type: "play",
      seat: "player_one",
      card: SEVEN_OF_HEARTS,
      runningTotal: 15,
      score: { total: 2, components: [{ kind: "fifteen", points: 2 }] },
    };
    const out = narrate(e, ctx);
    expect(out.text).toBe("You played the 7 of hearts. Pile 15. +2 for fifteen.");
    expect(out.points).toBe(2);
  });

  it("play — opponent run + pair", () => {
    const e: GameEvent = {
      type: "play",
      seat: "player_two",
      card: ACE_OF_CLUBS,
      runningTotal: 22,
      score: {
        total: 5,
        components: [
          { kind: "run", points: 3, length: 3 },
          { kind: "pair", points: 2 },
        ],
      },
    };
    const out = narrate(e, ctx);
    expect(out.who).toBe("opponent");
    expect(out.text).toBe(
      "Brass played the Ace of clubs. Pile 22. +5 for a run of 3 and a pair.",
    );
  });

  it("go — viewer", () => {
    const e: GameEvent = { type: "go", seat: "player_one" };
    const out = narrate(e, ctx);
    expect(out.text).toBe("You said go.");
    expect(out.who).toBe("you");
  });

  it("sub_pile_complete — last card (+1)", () => {
    const e: GameEvent = {
      type: "sub_pile_complete",
      lastPlayer: "player_one",
      lastCardPoints: 1,
    };
    const out = narrate(e, ctx);
    expect(out.text).toBe("Sub-pile closed. +1 for last card to you.");
    expect(out.points).toBe(1);
  });

  it("sub_pile_complete — thirty-one (+2)", () => {
    const e: GameEvent = {
      type: "sub_pile_complete",
      lastPlayer: "player_two",
      lastCardPoints: 2,
    };
    const out = narrate(e, ctx);
    expect(out.text).toBe("Sub-pile closed. +2 for thirty-one to Brass.");
  });

  it("sub_pile_complete — no last player (system close)", () => {
    const e: GameEvent = {
      type: "sub_pile_complete",
      lastPlayer: null,
      lastCardPoints: 0,
    };
    const out = narrate(e, ctx);
    expect(out.who).toBe("system");
    expect(out.text).toBe("Sub-pile closed.");
  });

  it("show — pone hand with breakdown", () => {
    const e: GameEvent = {
      type: "show",
      which: "pone",
      seat: "player_one",
      result: {
        total: 8,
        components: [
          { kind: "fifteen", points: 4 },
          { kind: "pair", points: 2 },
          { kind: "nobs", points: 1 },
          { kind: "run", points: 3, length: 3, multiplicity: 1 },
        ],
      },
    };
    const out = narrate(e, ctx);
    expect(out.kind).toBe("show");
    expect(out.who).toBe("you");
    expect(out.text).toContain("You counted the pone's hand for 8.");
    expect(out.text).toContain("Fifteens 4");
    expect(out.text).toContain("Pair 2");
    expect(out.text).toContain("Run of 3 3");
    expect(out.points).toBe(8);
  });

  it("show — empty breakdown (no points)", () => {
    const e: GameEvent = {
      type: "show",
      which: "dealer",
      seat: "player_two",
      result: { total: 0, components: [] },
    };
    const out = narrate(e, ctx);
    expect(out.text).toBe("Brass counted the dealer's hand for 0.");
  });

  it("show — crib labelled as 'the crib'", () => {
    const e: GameEvent = {
      type: "show",
      which: "crib",
      seat: "player_two",
      result: {
        total: 6,
        components: [{ kind: "fifteen", points: 4 }, { kind: "pair", points: 2 }],
      },
    };
    const out = narrate(e, ctx);
    expect(out.text).toContain("counted the crib for 6.");
  });

  it("win — no skunk", () => {
    const e: GameEvent = {
      type: "win",
      seat: "player_one",
      skunked: false,
    };
    const out = narrate(e, ctx);
    expect(out.who).toBe("you");
    expect(out.text).toBe("You won at 121.");
  });

  it("win — with skunk", () => {
    const e: GameEvent = {
      type: "win",
      seat: "player_two",
      skunked: true,
    };
    const out = narrate(e, ctx);
    expect(out.text).toBe("Brass won at 121. Skunk!");
  });
});
