/**
 * Pure narration of a `GameEvent` into a human-readable history line.
 * Framework-free; consumes engine types only. Mirrors `lib/board/geometry.ts`
 * in being a "feed it a typed input, get back a stable value" helper.
 *
 * The narrator does NOT read GameState. It receives just enough context
 * (viewer seat, opponent name, hand index, dealer) to attribute and number
 * each event. The HistoryCollector is responsible for assembling that
 * context from the live state and calling narrate() per event.
 */

import type { CardId, GameEvent, Seat } from "@/engine/types";
import { cardFromId } from "@/engine/deck";

export interface NarrationCtx {
  viewerSeat: Seat;
  opponentName: string;
  handIndex: number;
  dealer: Seat;
}

export interface NarrationLine {
  kind: GameEvent["type"];
  who: "you" | "opponent" | "system";
  text: string;
  points?: number;
  seat?: Seat;
  handIndex: number;
}

const RANK_NAMES: Record<string, string> = {
  A: "Ace",
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5",
  "6": "6",
  "7": "7",
  "8": "8",
  "9": "9",
  T: "10",
  J: "Jack",
  Q: "Queen",
  K: "King",
};

const SUIT_NAMES: Record<string, string> = {
  C: "clubs",
  D: "diamonds",
  H: "hearts",
  S: "spades",
};

export function cardName(id: CardId): string {
  const c = cardFromId(id);
  return `${RANK_NAMES[c.rank] ?? c.rank} of ${SUIT_NAMES[c.suit] ?? c.suit}`;
}

function whoOf(seat: Seat, viewerSeat: Seat): "you" | "opponent" {
  return seat === viewerSeat ? "you" : "opponent";
}

function name(seat: Seat, ctx: NarrationCtx): string {
  return seat === ctx.viewerSeat ? "You" : ctx.opponentName;
}

function nameLower(seat: Seat, ctx: NarrationCtx): string {
  return seat === ctx.viewerSeat ? "you" : ctx.opponentName;
}

function dealerLabel(ctx: NarrationCtx): string {
  return ctx.dealer === ctx.viewerSeat ? "You deal" : `${ctx.opponentName} deals`;
}

function whichLabel(which: "pone" | "dealer" | "crib"): string {
  if (which === "crib") return "the crib";
  if (which === "pone") return "the pone's hand";
  return "the dealer's hand";
}

export function narrate(e: GameEvent, ctx: NarrationCtx): NarrationLine {
  switch (e.type) {
    case "deal":
      return {
        kind: "deal",
        who: "system",
        text: `Hand ${e.handIndex + 1} dealt. ${dealerLabel(ctx)}.`,
        handIndex: ctx.handIndex,
      };

    case "discard": {
      const who = whoOf(e.seat, ctx.viewerSeat);
      const verb = who === "you" ? "discarded" : "discarded";
      const possessive = ctx.dealer === e.seat ? "their own" : "the dealer's";
      return {
        kind: "discard",
        who,
        text: `${name(e.seat, ctx)} ${verb} two cards to ${possessive} crib.`,
        seat: e.seat,
        handIndex: ctx.handIndex,
      };
    }

    case "cut": {
      let text = `Cut: ${cardName(e.card)}.`;
      if (e.nobs) {
        text += ` Nobs — ${nameLower(ctx.dealer, ctx)} score 2.`;
      }
      return {
        kind: "cut",
        who: "system",
        text,
        points: e.nobs ? 2 : undefined,
        seat: e.nobs ? ctx.dealer : undefined,
        handIndex: ctx.handIndex,
      };
    }

    case "play": {
      const who = whoOf(e.seat, ctx.viewerSeat);
      const parts: string[] = [];
      parts.push(
        `${name(e.seat, ctx)} played the ${cardName(e.card)}. Pile ${e.runningTotal}.`,
      );
      if (e.score.total > 0) {
        parts.push(`+${e.score.total} for ${describePeggingScore(e.score)}.`);
      }
      return {
        kind: "play",
        who,
        text: parts.join(" "),
        points: e.score.total > 0 ? e.score.total : undefined,
        seat: e.seat,
        handIndex: ctx.handIndex,
      };
    }

    case "go": {
      const who = whoOf(e.seat, ctx.viewerSeat);
      const verb = who === "you" ? "said" : "said";
      return {
        kind: "go",
        who,
        text: `${name(e.seat, ctx)} ${verb} go.`,
        seat: e.seat,
        handIndex: ctx.handIndex,
      };
    }

    case "sub_pile_complete": {
      if (e.lastPlayer === null) {
        return {
          kind: "sub_pile_complete",
          who: "system",
          text: "Sub-pile closed.",
          handIndex: ctx.handIndex,
        };
      }
      const who = whoOf(e.lastPlayer, ctx.viewerSeat);
      const verb = e.lastCardPoints === 2 ? "for thirty-one" : "for last card";
      return {
        kind: "sub_pile_complete",
        who,
        text: `Sub-pile closed. +${e.lastCardPoints} ${verb} to ${nameLower(e.lastPlayer, ctx)}.`,
        points: e.lastCardPoints,
        seat: e.lastPlayer,
        handIndex: ctx.handIndex,
      };
    }

    case "show": {
      const who = whoOf(e.seat, ctx.viewerSeat);
      const what = whichLabel(e.which);
      const head = `${name(e.seat, ctx)} counted ${what} for ${e.result.total}.`;
      const breakdown = describeShowBreakdown(e.result);
      return {
        kind: "show",
        who,
        text: breakdown ? `${head} (${breakdown})` : head,
        points: e.result.total,
        seat: e.seat,
        handIndex: ctx.handIndex,
      };
    }

    case "win": {
      const who = whoOf(e.seat, ctx.viewerSeat);
      const head = `${name(e.seat, ctx)} won at 121.`;
      return {
        kind: "win",
        who,
        text: e.skunked ? `${head} Skunk!` : head,
        seat: e.seat,
        handIndex: ctx.handIndex,
      };
    }
  }
}

function describePeggingScore(score: {
  components: { kind: string; length?: number }[];
}): string {
  const labels: string[] = [];
  for (const c of score.components) {
    switch (c.kind) {
      case "fifteen":
        labels.push("fifteen");
        break;
      case "thirty_one":
        labels.push("thirty-one");
        break;
      case "pair":
        labels.push("a pair");
        break;
      case "pair_royal":
        labels.push("three of a kind");
        break;
      case "double_pair_royal":
        labels.push("four of a kind");
        break;
      case "run":
        labels.push(`a run of ${c.length ?? 3}`);
        break;
      case "last_card":
        labels.push("last card");
        break;
      case "go":
        labels.push("go");
        break;
    }
  }
  return labels.join(" and ");
}

function describeShowBreakdown(result: {
  components: { kind: string; length?: number; multiplicity?: number; points: number }[];
}): string {
  if (result.components.length === 0) return "";
  return result.components
    .map((c) => {
      switch (c.kind) {
        case "fifteen":
          return `Fifteens ${c.points}`;
        case "pair":
          return `Pair ${c.points}`;
        case "pair_royal":
          return `Three of a kind ${c.points}`;
        case "double_pair_royal":
          return `Four of a kind ${c.points}`;
        case "run":
          return `Run of ${c.length ?? 3} ${c.points}`;
        case "flush":
          return `Flush of ${c.length ?? 4} ${c.points}`;
        case "nobs":
          return `Nobs ${c.points}`;
        default:
          return `+${c.points}`;
      }
    })
    .join(" + ");
}
