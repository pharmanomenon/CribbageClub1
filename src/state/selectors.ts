import type {
  CardId,
  GameEvent,
  GameState,
  PeggingPlay,
  PeggingScore,
  Phase,
  ScoringResult,
  Seat,
} from "@/engine/types";
import { otherSeat } from "@/engine/types";
import { cardValue } from "@/engine/deck";
import { canSeatPlay, legalPlays } from "@/engine/pegging";
import { classifyPeggingScore, type PeggingFlashAttrs } from "@/lib/eventIntensity";

/**
 * Redacted per-seat view (CLAUDE.md INV-7). Components NEVER receive raw
 * GameState. During discard/cut/pegging the opponent's hand is exposed as
 * counts only. The opponent's keep set is exposed only during show_pone /
 * show_dealer / show_crib / complete; crib only during show_crib / complete.
 */
export interface ViewerState {
  phase: Phase;
  viewerSeat: Seat;
  dealer: Seat;
  turn: Seat;
  isViewerTurn: boolean;
  scores: Record<Seat, number>;
  previousScores: Record<Seat, number>;
  handIndex: number;
  winner: Seat | null;

  viewerHand: CardId[];
  opponentHandCount: number;

  viewerKeep: CardId[];
  opponentKeep: CardId[] | null;
  crib: CardId[] | null;

  starter: CardId | null;
  pegging: {
    pile: PeggingPlay[];
    runningTotal: number;
    lastToPlay: Seat | null;
  };

  /** Card ids in the viewer's hand that are legally playable right now. */
  legalViewerPlays: CardId[];
  viewerCanPlay: boolean;

  scoredShow: { pone: boolean; dealer: boolean; crib: boolean };
}

export function viewForSeat(state: GameState, viewerSeat: Seat): ViewerState {
  const opp = otherSeat(viewerSeat);
  const showPhase =
    state.phase === "show_pone" ||
    state.phase === "show_dealer" ||
    state.phase === "show_crib" ||
    state.phase === "complete";
  const cribPhase = state.phase === "show_crib" || state.phase === "complete";

  const viewerCanPlay = state.phase === "pegging" && canSeatPlay(state, viewerSeat);
  const legalViewerPlays =
    state.phase === "pegging" ? legalPlays(state, viewerSeat) : [];

  // Forward-migrate previousScores defensively (INV-15 migration). Older
  // persisted state may lack the field; default to current scores.
  const previousScores = state.previousScores ?? {
    player_one: state.scores.player_one,
    player_two: state.scores.player_two,
  };

  return {
    phase: state.phase,
    viewerSeat,
    dealer: state.dealer,
    turn: state.turn,
    isViewerTurn: state.turn === viewerSeat,
    scores: state.scores,
    previousScores: {
      player_one: Math.min(previousScores.player_one ?? state.scores.player_one, state.scores.player_one),
      player_two: Math.min(previousScores.player_two ?? state.scores.player_two, state.scores.player_two),
    },
    handIndex: state.handIndex,
    winner: state.winner,
    viewerHand: state.hands[viewerSeat],
    opponentHandCount: state.hands[opp].length,
    viewerKeep: state.keep[viewerSeat],
    opponentKeep: showPhase ? state.keep[opp] : null,
    crib: cribPhase ? state.crib : null,
    starter: state.starter,
    pegging: {
      pile: state.pegging.pile,
      runningTotal: state.pegging.runningTotal,
      lastToPlay: state.pegging.lastToPlay,
    },
    legalViewerPlays,
    viewerCanPlay,
    scoredShow: state.scoredShow,
  };
}

// ---------------------------------------------------------------------------
// Derived UI labels (computed once, used by Surfaces) — CLAUDE.md INV-6.
// ---------------------------------------------------------------------------

/** Italic Playfair label that lives at the top of the felt's SurfaceHeader. */
export function selectTurnLabel(view: ViewerState, opponentName: string): string {
  if (view.winner) {
    return view.winner === view.viewerSeat ? "You won." : `${opponentName} won.`;
  }
  switch (view.phase) {
    case "discard":
      return "Discard two cards";
    case "cut":
      return view.viewerSeat === otherSeat(view.dealer)
        ? "You cut for the starter"
        : `${opponentName} cuts for the starter`;
    case "pegging":
      return view.isViewerTurn ? "Your play" : `${opponentName}'s play`;
    case "show_pone":
      return view.viewerSeat === otherSeat(view.dealer)
        ? "Count your hand"
        : `${opponentName} counts their hand`;
    case "show_dealer":
      return view.viewerSeat === view.dealer
        ? "Count your hand"
        : `${opponentName} counts their hand`;
    case "show_crib":
      return view.viewerSeat === view.dealer
        ? "Count your crib"
        : `${opponentName} counts their crib`;
    case "complete":
      return "Game over";
  }
}

/** What ACTION-button label belongs in the bottom-right of the felt? */
export function selectActionLabel(view: ViewerState, opponentName: string): {
  label: string;
  enabled: boolean;
} {
  switch (view.phase) {
    case "discard":
      return { label: "Discard", enabled: false }; // surface re-enables based on selection
    case "cut":
      return {
        label: view.viewerSeat === otherSeat(view.dealer) ? "Cut the deck" : `${opponentName} is cutting`,
        enabled: view.viewerSeat === otherSeat(view.dealer),
      };
    case "pegging":
      if (!view.isViewerTurn) return { label: `${opponentName} is thinking`, enabled: false };
      if (!view.viewerCanPlay) return { label: "Say go", enabled: true };
      return { label: "Tap a card", enabled: false };
    case "show_pone": {
      const actor = otherSeat(view.dealer);
      return actor === view.viewerSeat
        ? { label: "Count", enabled: !view.scoredShow.pone }
        : { label: `${opponentName} is counting`, enabled: false };
    }
    case "show_dealer":
      return view.viewerSeat === view.dealer
        ? { label: "Count", enabled: !view.scoredShow.dealer }
        : { label: `${opponentName} is counting`, enabled: false };
    case "show_crib":
      if (view.viewerSeat === view.dealer) {
        if (!view.scoredShow.crib) return { label: "Count crib", enabled: true };
        return { label: "Next hand", enabled: true };
      }
      return { label: `${opponentName} is counting`, enabled: false };
    case "complete":
      return { label: "New game", enabled: true };
  }
}

/** Pegging score flash label — derived from the most recent play event.
 *  Single-string form ("Fifteen + Pair — 4!") kept for any legacy callers.
 *  The new pegging flash uses `selectScoringFlashCaption` + a separate
 *  `"+N"` score line for a fixed-width stacked layout. */
export function selectScoringFlashLabel(score: PeggingScore): string | null {
  if (score.total === 0) return null;
  const caption = selectScoringFlashCaption(score);
  if (!caption) return null;
  return `${caption} — ${score.total}!`;
}

/** Just the component-list portion ("Fifteen + Pair") for the stacked
 *  medallion's caption line. Returns null when there are no scoring
 *  components. Captions are micro-caps in the renderer (`type-micro`),
 *  so component names stay in title case here. */
export function selectScoringFlashCaption(score: PeggingScore): string | null {
  if (score.components.length === 0) return null;
  const parts: string[] = [];
  for (const c of score.components) {
    if (c.kind === "fifteen") parts.push("Fifteen");
    else if (c.kind === "thirty_one") parts.push("Thirty-one");
    else if (c.kind === "pair") parts.push("Pair");
    else if (c.kind === "pair_royal") parts.push("Three of a kind");
    else if (c.kind === "double_pair_royal") parts.push("Four of a kind");
    else if (c.kind === "run") parts.push(`Run of ${c.length}`);
  }
  return parts.length > 0 ? parts.join(" + ") : null;
}

export function describeShowResult(result: ScoringResult): string[] {
  return result.components.map((c) => {
    switch (c.kind) {
      case "fifteen": return `Fifteens for ${c.points}`;
      case "pair": return `Pair for ${c.points}`;
      case "pair_royal": return `Three of a kind for ${c.points}`;
      case "double_pair_royal": return `Four of a kind for ${c.points}`;
      case "run": return `Run of ${c.length} (×${c.multiplicity}) for ${c.points}`;
      case "flush": return `Flush of ${c.length} for ${c.points}`;
      case "nobs": return `Nobs for ${c.points}`;
    }
  });
}

/** Compute viewer's playable card set as a Set for quick lookup in the row. */
export function selectLegalPlays(view: ViewerState): Set<CardId> {
  return new Set(view.legalViewerPlays);
}

/** Compute the value of a card, exposed via the engine deck helper. */
export function cardFaceValue(id: CardId): number {
  return cardValue(id);
}

/** Last play event extracted from a transient event list — used by overlays. */
export function selectLastPlayEvent(events: readonly GameEvent[]):
  | { seat: Seat; card: CardId; score: PeggingScore; runningTotal: number }
  | null {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]!;
    if (e.type === "play") return e;
  }
  return null;
}

/**
 * One unified flash payload for the pegging surface. Picks the most-specific
 * event in the batch so that:
 *   - a scoring play (`play` with total > 0) wins; the tier classifier and
 *     existing pegging-score label drive the medallion / burst.
 *   - a `sub_pile_complete` with lastCardPoints === 1 produces a satisfying
 *     "Last card +1" flash — fills what would otherwise be a silent moment.
 *   - a `go` event produces a subtle "Go" flash — same.
 *
 * `sub_pile_complete` with lastCardPoints === 2 (exact 31) is deliberately
 * suppressed because the matching `play` event already produced a 31 flash
 * with the brass pip.
 */
export type FlashKind = "play" | "go" | "last_card";

export interface FlashContent {
  kind: FlashKind;
  /** Micro-caps caption line ("FIFTEEN + PAIR", "GO", "LAST CARD"). */
  caption: string;
  /** Big display score line ("+4", "+1", null when no score). */
  score: string | null;
  attrs: PeggingFlashAttrs;
  seat: Seat;
}

export function selectFlashContent(
  events: readonly GameEvent[],
): FlashContent | null {
  // 1) Highest priority: any scoring play in the batch.
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]!;
    if (e.type === "play" && e.score.total > 0) {
      const caption = selectScoringFlashCaption(e.score);
      if (!caption) return null;
      return {
        kind: "play",
        caption,
        score: `+${e.score.total}`,
        attrs: classifyPeggingScore(e.score),
        seat: e.seat,
      };
    }
  }
  // 2) Next: sub_pile_complete with a +1 last-card bonus (skip the +2 case
  //    because the play already flashed Thirty-one).
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]!;
    if (
      e.type === "sub_pile_complete" &&
      e.lastCardPoints === 1 &&
      e.lastPlayer !== null
    ) {
      return {
        kind: "last_card",
        caption: "Last card",
        score: "+1",
        attrs: { intensity: "satisfying", isThirtyOne: false, isQuad: false },
        seat: e.lastPlayer,
      };
    }
  }
  // 3) Lowest: a go event.
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]!;
    if (e.type === "go") {
      return {
        kind: "go",
        caption: "Go",
        score: null,
        attrs: { intensity: "subtle", isThirtyOne: false, isQuad: false },
        seat: e.seat,
      };
    }
  }
  return null;
}
