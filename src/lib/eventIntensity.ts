/**
 * Pure UI-layer classifier mapping engine events to a four-tier feedback
 * intensity hierarchy. Lets the same engine output drive subtle / satisfying
 * / explosive / legendary visual responses without the engine knowing
 * anything about presentation.
 *
 * Used by:
 *   - PeggingScoreFlash (pegging plays)
 *   - ShowReviewOverlay  (hand / crib counts)
 *   - Peg + ScoreRail    (score-track pulse intensity)
 *   - CompleteSurface    (skunk / double-skunk celebration)
 */

import type { PeggingScore, ScoringResult } from "@/engine/types";

export type Intensity = "subtle" | "satisfying" | "explosive" | "legendary";
export type WinIntensity = "standard" | "skunk" | "double_skunk";

export interface PeggingFlashAttrs {
  intensity: Intensity;
  /** Any component is `thirty_one`. Iconic exact-31 closure deserves its own
   *  badge regardless of the base tier. */
  isThirtyOne: boolean;
  /** Double pair royal (four of a kind). Visually one of cribbage's loudest
   *  pegging moments — escalate to the biggest spark burst. */
  isQuad: boolean;
}

export function classifyPeggingScore(score: PeggingScore): PeggingFlashAttrs {
  const isThirtyOne = score.components.some((c) => c.kind === "thirty_one");
  const isQuad = score.components.some((c) => c.kind === "double_pair_royal");
  const hasPairRoyal = score.components.some((c) => c.kind === "pair_royal");
  const hasLongRun = score.components.some(
    (c) => c.kind === "run" && (c.length ?? 0) >= 5,
  );
  // Thresholds tuned for "user-noticeable rhythm per game", not raw rarity.
  // A typical 8-hand game now yields ~3-4 satisfying flashes (single 15s and
  // pairs) and 1-2 explosive flashes (runs / combos).
  let intensity: Intensity;
  if (score.total >= 3 || isQuad || hasPairRoyal || hasLongRun) {
    intensity = "explosive";
  } else if (score.total >= 2) {
    intensity = "satisfying";
  } else {
    intensity = "subtle";
  }
  return { intensity, isThirtyOne, isQuad };
}

export interface ShowAttrs {
  intensity: Intensity;
  /** Exactly 29 — the perfect hand. Custom title "Perfect hand". */
  isPerfect29: boolean;
}

export function classifyShowResult(result: ScoringResult): ShowAttrs {
  const t = result.total;
  // Thresholds picked so a typical 8-hand game produces ~2 explosive
  // overlays (drumroll + sparks) and ~1 legendary overlay (banner badge),
  // rather than ~1 every several games at the prior cribbage-rarity tuning.
  let intensity: Intensity;
  if (t >= 16) intensity = "legendary";
  else if (t >= 10) intensity = "explosive";
  else if (t >= 5) intensity = "satisfying";
  else intensity = "subtle";
  return { intensity, isPerfect29: t === 29 };
}

export function classifyWin(
  _winnerScore: number,
  loserScore: number,
): WinIntensity {
  if (loserScore < 61) return "double_skunk";
  if (loserScore < 91) return "skunk";
  return "standard";
}

/** Per-peg halo pulse size, derived from the score-jump delta on this update.
 *  Tuned to mirror the pegging classifier — a single fifteen (+2) gets the
 *  satisfying halo, any combo (+3) escalates to the medium halo, and the rare
 *  +12 jump (double pair royal) goes legendary. Hand counts (5-30 deltas)
 *  always land at least explosive, which matches the visible peg leap. */
export function classifyScoreJump(delta: number): Intensity {
  if (delta >= 12) return "legendary";
  if (delta >= 3) return "explosive";
  if (delta >= 2) return "satisfying";
  return "subtle";
}
