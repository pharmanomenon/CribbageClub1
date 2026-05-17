import { create } from "zustand";
import type { GameEvent, GameState, Move, Seat } from "@/engine/types";
import type { GameTransport } from "./GameTransport";
import { viewForSeat, type ViewerState } from "./selectors";
import { useHistoryStore } from "./useHistoryStore";

interface GameStoreState {
  status: "idle" | "loading" | "ready" | "error";
  state: GameState | null;
  view: ViewerState | null;
  viewerSeat: Seat | null;
  opponentName: string;
  lastEvents: GameEvent[];
  error: string | null;
  init: (transport: GameTransport) => Promise<void>;
  dispatch: (move: Move) => Promise<void>;
  newGame: () => Promise<void>;
}

export const useGameStore = create<GameStoreState>((set, get) => {
  let transport: GameTransport | null = null;
  let unsubscribe: (() => void) | null = null;

  function ingest(state: GameState, events: GameEvent[]): void {
    const viewerSeat = get().viewerSeat;
    if (!viewerSeat) return;
    set({
      state,
      view: viewForSeat(state, viewerSeat),
      lastEvents: events,
    });
  }

  return {
    status: "idle",
    state: null, // INV-4: null on first render — server and client agree.
    view: null,
    viewerSeat: null,
    opponentName: "Opponent",
    lastEvents: [],
    error: null,

    init: async (t) => {
      // Idempotent: skip if we already initialised against this transport.
      if (transport === t && get().status === "ready") return;
      if (get().status === "loading") return;

      set({ status: "loading", error: null });
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
      transport = t;

      try {
        const { state, viewerSeat } = await t.load();
        unsubscribe = t.subscribe((s, events) => ingest(s, events));
        set({
          status: "ready",
          state,
          view: viewForSeat(state, viewerSeat),
          viewerSeat,
          opponentName: t.meta.opponentName,
          lastEvents: [],
        });
      } catch (e) {
        const message = (e as Error).message ?? String(e);
        console.error("[useGameStore] init failed:", e);
        set({ status: "error", error: message });
      }
    },

    dispatch: async (move) => {
      if (!transport) throw new Error("dispatch called before init");
      try {
        const out = await transport.submit(move);
        ingest(out.state, out.events);
      } catch (e) {
        console.error("[useGameStore] dispatch failed:", e);
        throw e;
      }
    },

    newGame: async () => {
      if (!transport) throw new Error("newGame called before init");
      // Clear the UX history before the next ingest so the new game's first
      // `deal` line isn't deduped against a stale entry, and so the drawer
      // starts fresh for the new game.
      useHistoryStore.getState().clear();
      const out = await transport.newGame();
      set({ viewerSeat: out.viewerSeat });
      ingest(out.state, [{ type: "deal", handIndex: 0 }]);
    },
  };
});
