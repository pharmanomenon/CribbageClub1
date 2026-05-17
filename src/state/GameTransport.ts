import type { GameEvent, GameState, Move, Seat } from "@/engine/types";

export interface GameTransport {
  load(): Promise<{ state: GameState; viewerSeat: Seat }>;
  submit(move: Move): Promise<{ state: GameState; events: GameEvent[] }>;
  subscribe(onState: (s: GameState, events: GameEvent[]) => void): () => void;
  newGame(): Promise<{ state: GameState; viewerSeat: Seat }>;
  meta: { isSolo: boolean; opponentName: string };
}
