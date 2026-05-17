/**
 * The ONLY writer to game state in the database (README §7).
 *
 * Contract:
 *  - Validate the caller's identity against game_players.seat before any
 *    mutation.
 *  - Run move payloads through schema validation, then through the engine's
 *    reduce() — the SAME function the client uses optimistically.
 *  - Use optimistic concurrency on game_state.version: the move carries
 *    expectedVersion; on mismatch return version_conflict and the client
 *    re-syncs from the latest snapshot.
 *  - Use moves.client_move_id for idempotency so a retried submit never
 *    double-applies.
 *
 * In the offline-only pass these are short-circuit stubs (CLAUDE.md INV-10).
 * Bodies short-circuit on !hasBackend(). The signatures are the realtime-
 * channel shape (README §6.4) so swapping to a real implementation is an
 * internal change here.
 */

import type { GameState, Move } from "@/engine/types";
import { hasBackend } from "@/lib/backend/config";

export interface CreateGameInput {
  byUserId: string;
}

export interface CreateGameResult {
  gameId: string;
  inviteToken: string;
}

export async function createGameServerSide(
  _input: CreateGameInput,
): Promise<CreateGameResult> {
  if (!hasBackend()) {
    throw new Error("unsupported_offline_build");
  }
  // Real implementation: insert into games + game_players + game_state +
  // game_invites; return the new game_id and invite token.
  throw new Error("not_implemented_yet");
}

export interface ApplyMoveInput {
  gameId: string;
  byUserId: string;
  move: Move;
  expectedVersion: number;
  clientMoveId: string;
}

export type ApplyMoveResult =
  | { ok: true; state: GameState; version: number }
  | { ok: false; reason: "version_conflict" | "not_a_member" | "rejected"; message?: string };

export async function applyMoveServer(_input: ApplyMoveInput): Promise<ApplyMoveResult> {
  if (!hasBackend()) {
    return { ok: false, reason: "rejected", message: "unsupported_offline_build" };
  }
  // Real implementation:
  //   1. Verify game_players.seat for byUserId.
  //   2. Read current snapshot + version; if version != expectedVersion → conflict.
  //   3. Idempotency: if moves.client_move_id already exists, return the
  //      already-applied state.
  //   4. Run reduce(snapshot, move). On reject, return { ok: false, reason: "rejected" }.
  //   5. Insert moves row; update game_state.snapshot + version + games.{phase, scores, winner}.
  throw new Error("not_implemented_yet");
}

export interface FetchSnapshotResult {
  state: GameState;
  version: number;
}

export async function fetchSnapshotServer(_gameId: string): Promise<FetchSnapshotResult> {
  if (!hasBackend()) {
    throw new Error("unsupported_offline_build");
  }
  throw new Error("not_implemented_yet");
}
