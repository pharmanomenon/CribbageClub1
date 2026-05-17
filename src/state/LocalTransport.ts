import type { GameEvent, GameState, Move, Seat } from "@/engine/types";
import { createGame, reduce } from "@/engine/reduce";
import { chooseMove } from "@/engine/ai";
import { makeRng } from "@/engine/rng";
import { schedule } from "@/lib/scheduler";
import { usePreferences } from "@/state/usePreferences";
import type { GameTransport } from "./GameTransport";

const STORAGE_KEY = "cribbageclub.solo.v1";
const AI_SEAT: Seat = "player_two"; // Brass always plays seat 2 in solo
const VIEWER_SEAT: Seat = "player_one";

// AI think pacing — picked so the existing PeggingScoreFlash (1600 ms) plays
// through before the next AI move arrives. Single non-subscribed read of the
// `pacing` pref at schedule time (NOT a Zustand subscription).
const AI_THINK_BASE_MS = 1900;
const AI_THINK_AFTER_SCORE_MS = 3200;

function eventsHaveScore(events: readonly GameEvent[]): boolean {
  return events.some((e) => {
    switch (e.type) {
      case "play":
        return e.score.total > 0;
      case "show":
        return e.result.total > 0;
      case "cut":
        return e.nobs;
      case "sub_pile_complete":
        return e.lastCardPoints > 0;
      default:
        return false;
    }
  });
}

function computeAiDelay(events: readonly GameEvent[]): number {
  if (usePreferences.getState().pacing === "instant") return 0;
  return eventsHaveScore(events) ? AI_THINK_AFTER_SCORE_MS : AI_THINK_BASE_MS;
}

interface PersistedSave {
  schemaVersion: 2;
  state: GameState;
}

/**
 * Solo transport. The ONLY place localStorage is touched and the ONLY place
 * the AI is driven (CLAUDE.md §6.3 / INV-5). After submit() applies the human
 * move, the transport itself checks isAiTurn(state) and schedules Brass.
 */
export class LocalTransport implements GameTransport {
  readonly meta = { isSolo: true, opponentName: "Brass" } as const;
  private state: GameState | null = null;
  private listeners = new Set<(s: GameState, events: GameEvent[]) => void>();
  private aiCancel: { cancel: () => void } | null = null;
  private aiRng = makeRng(0xb2a55a1d); // seeded; never wall-clock

  async load(): Promise<{ state: GameState; viewerSeat: Seat }> {
    const persisted = readPersisted();
    if (persisted && isPlausibleState(persisted)) {
      this.state = persisted;
    } else {
      this.state = createGame({ seed: makeSeed(), dealer: VIEWER_SEAT });
      writePersisted(this.state);
    }
    return { state: this.state, viewerSeat: VIEWER_SEAT };
  }

  async newGame(): Promise<{ state: GameState; viewerSeat: Seat }> {
    this.cancelPendingAi();
    this.state = createGame({ seed: makeSeed(), dealer: VIEWER_SEAT });
    writePersisted(this.state);
    this.emit(this.state, [{ type: "deal", handIndex: 0 }]);
    return { state: this.state, viewerSeat: VIEWER_SEAT };
  }

  async submit(move: Move): Promise<{ state: GameState; events: GameEvent[] }> {
    if (!this.state) throw new Error("LocalTransport not loaded");
    const out = reduce(this.state, move);
    if (!out.ok) {
      throw new Error(`Engine rejected move: ${out.reason}`);
    }
    this.state = out.state;
    writePersisted(this.state);
    this.emit(this.state, out.events);
    this.scheduleAiIfNeeded(out.events);
    return { state: this.state, events: out.events };
  }

  subscribe(fn: (s: GameState, events: GameEvent[]) => void): () => void {
    this.listeners.add(fn);
    // Kick off Brass if it's their turn — covers the "viewer is dealer, so
    // Brass-as-pone needs to discard first" case at game start, and any
    // mid-game subscribe (e.g. after re-mount). No prior events in this
    // context → base delay.
    this.scheduleAiIfNeeded([]);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(state: GameState, events: GameEvent[]): void {
    for (const fn of this.listeners) fn(state, events);
  }

  private scheduleAiIfNeeded(precedingEvents: readonly GameEvent[]): void {
    if (!this.state) return;
    if (this.state.winner) return;
    if (!isAiTurn(this.state)) return;
    this.cancelPendingAi();
    const delay = computeAiDelay(precedingEvents);
    this.aiCancel = schedule(() => {
      this.aiCancel = null;
      this.runAiMove();
    }, delay);
  }

  private runAiMove(): void {
    if (!this.state) return;
    if (!isAiTurn(this.state)) return;
    const move = chooseMove(this.state, AI_SEAT, this.aiRng);
    const out = reduce(this.state, move);
    if (!out.ok) {
      // Should never happen with a legal-move chooser; log via thrown error
      // captured by transport boundary.
      throw new Error(`Brass picked illegal move (${out.reason})`);
    }
    this.state = out.state;
    writePersisted(this.state);
    this.emit(this.state, out.events);
    this.scheduleAiIfNeeded(out.events);
  }

  private cancelPendingAi(): void {
    if (this.aiCancel) {
      this.aiCancel.cancel();
      this.aiCancel = null;
    }
  }
}

/** Pure: should Brass act now? */
export function isAiTurn(state: GameState): boolean {
  if (state.winner) return false;
  switch (state.phase) {
    case "discard":
      return state.hands[AI_SEAT].length === 6; // Brass still needs to discard
    case "cut":
      return state.dealer === VIEWER_SEAT; // non-dealer cuts; if viewer is dealer, Brass cuts
    case "pegging":
      return state.turn === AI_SEAT;
    case "show_pone": {
      // Pone (non-dealer) is the actor for show_pone.
      const pone: Seat = state.dealer === VIEWER_SEAT ? AI_SEAT : VIEWER_SEAT;
      return pone === AI_SEAT && !state.scoredShow.pone;
    }
    case "show_dealer":
      return state.dealer === AI_SEAT && !state.scoredShow.dealer;
    case "show_crib":
      return state.dealer === AI_SEAT && !state.scoredShow.crib;
    case "complete":
      return false;
  }
}

function readPersisted(): GameState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedSave;
    if (!parsed || typeof parsed !== "object" || !parsed.state) return null;
    return forwardMigrate(parsed.state);
  } catch {
    return null;
  }
}

function isPlausibleState(s: GameState): boolean {
  if (typeof s !== "object" || s === null) return false;
  if (typeof s.phase !== "string" || typeof s.dealer !== "string" || typeof s.turn !== "string") {
    return false;
  }
  if (!s.hands || !s.scores || !s.pegging) return false;
  // Card ids in this engine are numbers 0..51. Old prototype saves used
  // strings like "KD" — reject those so we forward to a fresh game.
  for (const seat of ["player_one", "player_two"] as const) {
    const hand = s.hands[seat];
    if (!Array.isArray(hand)) return false;
    for (const id of hand) {
      if (typeof id !== "number" || id < 0 || id > 51) return false;
    }
  }
  return true;
}

function writePersisted(state: GameState): void {
  if (typeof window === "undefined") return;
  const save: PersistedSave = { schemaVersion: 2, state };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
}

/**
 * Forward-migrate older persisted saves (INV-15 migration clause).
 * Older saves may lack `previousScores`; seed it from `scores`.
 */
function forwardMigrate(state: GameState): GameState {
  const migrated: GameState = { ...state };
  if (!migrated.previousScores) {
    migrated.previousScores = {
      player_one: migrated.scores.player_one,
      player_two: migrated.scores.player_two,
    };
  }
  if (!migrated.scoredShow) {
    migrated.scoredShow = { pone: false, dealer: false, crib: false };
  }
  if (!migrated.keep) {
    migrated.keep = { player_one: [], player_two: [] };
  }
  return migrated;
}

function makeSeed(): number {
  // First seed for a new game: a deterministic seed grounded in
  // crypto.getRandomValues when available; never derived from a render path.
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0]!;
  }
  // Fallback: low-entropy seed; only used in test/SSR contexts.
  return Math.floor((Date.now() ^ 0x9e3779b9) >>> 0);
}
