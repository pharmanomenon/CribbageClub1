import type { GameEvent, GameState, Move, Seat } from "@/engine/types";
import type { GameTransport } from "./GameTransport";

/**
 * ServerTransport — stub for the offline-only pass. The signature shape is
 * the realtime-channel shape (CLAUDE.md §6.4) so the eventual wiring is an
 * internal change to this file only.
 *
 * Gated by hasBackend() at every caller, so these throws never execute in
 * the offline build.
 */
export class ServerTransport implements GameTransport {
  readonly meta = { isSolo: false, opponentName: "Opponent" } as const;
  constructor(_gameId: string) {
    void _gameId;
  }
  async load(): Promise<{ state: GameState; viewerSeat: Seat }> {
    throw new Error("unsupported_offline_build");
  }
  async newGame(): Promise<{ state: GameState; viewerSeat: Seat }> {
    throw new Error("unsupported_offline_build");
  }
  async submit(_move: Move): Promise<{ state: GameState; events: GameEvent[] }> {
    void _move;
    throw new Error("unsupported_offline_build");
  }
  subscribe(_fn: (s: GameState, events: GameEvent[]) => void): () => void {
    void _fn;
    throw new Error("unsupported_offline_build");
  }
}
