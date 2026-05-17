"use client";

import { useEffect, useRef, useState } from "react";
import { scoreToXY, type Lane } from "@/lib/board/geometry";
import { schedule } from "@/lib/scheduler";
import { classifyScoreJump, type Intensity } from "@/lib/eventIntensity";
import { useSteppedScore } from "@/ui/hooks/useSteppedScore";

export type PegVariant = "viewer" | "opponent" | "viewerTrail" | "opponentTrail";

interface Props {
  score: number;
  lane: Lane;
  variant: PegVariant;
}

/**
 * Fires once whenever `score` increases (front pegs only). Owns its own
 * scheduler token (INV-9). Returns a key that increments per pulse plus the
 * intensity tier of the jump, so the halo can render at a size proportional
 * to the score delta (subtle = small, legendary = ring fills the rail).
 */
function usePulseOnIncrease(
  score: number,
  enabled: boolean,
): { pulseKey: number; intensity: Intensity } {
  const prevRef = useRef<number | null>(null);
  const cancelRef = useRef<{ cancel: () => void } | null>(null);
  const [pulseKey, setPulseKey] = useState(0);
  const [intensity, setIntensity] = useState<Intensity>("subtle");

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = score;
    if (!enabled) return;
    if (prev === null) return;
    if (score <= prev) return;
    setIntensity(classifyScoreJump(score - prev));
    setPulseKey((k) => k + 1);
    if (cancelRef.current) cancelRef.current.cancel();
    cancelRef.current = schedule(() => {
      cancelRef.current = null;
    }, 1900);
  }, [score, enabled]);

  useEffect(() => {
    return () => {
      if (cancelRef.current) {
        cancelRef.current.cancel();
        cancelRef.current = null;
      }
    };
  }, []);

  return { pulseKey, intensity };
}

/**
 * A single peg, positioned via plain CSS transform (CLAUDE.md INV-8 — the
 * structural fix for the "pegs at origin" bug). Score → coordinate math is
 * pure (geometry.ts). Motion via `transform: translate(...)` + 500 ms
 * cubic-bezier transition.
 *
 * Premium spheroid lighting: brass rim ring, multi-stop dome highlight,
 * crown specular, blurred under-shadow for grounding.
 *
 * Front pegs (non-trail) emit a one-shot halo pulse when their score
 * increases. Trail pegs do not — they're catching up to the previous front
 * position, not scoring.
 */
export function Peg({ score, lane, variant }: Props): React.ReactNode {
  const isTrail = variant === "viewerTrail" || variant === "opponentTrail";
  const isViewer = variant === "viewer" || variant === "viewerTrail";
  // Trail peg leaps in one motion after a short delay (lets the flash beat
  // register first). Front peg walks hole-by-hole at 75ms / hole, starting
  // after the trail leap has launched. Mirrors the cribbage rhythm.
  const { visual: visualScore, stepping } = useSteppedScore(
    score,
    !isTrail,
    isTrail ? 180 : 700,
    150,
  );
  const pos = scoreToXY(visualScore, lane);
  const gradId = `pegGrad-${variant}`;
  const baseStops = isViewer
    ? { mid: "#4a7bcf", deep: "#15346f", rim: "#0d2553" }
    : { mid: "#e25563", deep: "#6b1018", rim: "#3e0509" };
  const { pulseKey, intensity } = usePulseOnIncrease(score, !isTrail);
  const haloStroke = isViewer ? "rgba(180,205,255,0.85)" : "rgba(255,205,180,0.85)";
  // Halo class scales with the score-jump intensity.
  const haloAnim =
    intensity === "legendary" ? "animate-score-hit-lg"
      : intensity === "explosive" ? "animate-score-hit-md"
      : "animate-score-hit";
  const haloWidth =
    intensity === "legendary" ? 2.2
      : intensity === "explosive" ? 1.8
      : 1.4;
  // Front peg uses a short linear transition while stepping so each hole
  // briefly settles before the next step fires. Trail peg uses a snappier
  // ease for its single leap. Outside stepping, idle nudges (e.g. resize)
  // ride the original smooth ease.
  const transitionCss = stepping
    ? "transform 115ms linear"
    : isTrail
      ? "transform 600ms cubic-bezier(0.16, 1, 0.3, 1)"
      : "transform 850ms cubic-bezier(0.4, 0, 0.2, 1)";

  return (
    <g
      style={{
        transform: `translate(${pos.x}px, ${pos.y}px)`,
        transition: transitionCss,
        opacity: isTrail ? 0.62 : 1,
      }}
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
          <stop offset="22%" stopColor={baseStops.mid} stopOpacity="0.95" />
          <stop offset="70%" stopColor={baseStops.deep} />
          <stop offset="100%" stopColor={baseStops.rim} />
        </radialGradient>
      </defs>
      {/* Under-shadow — blurred radial ellipse for grounding. */}
      <ellipse
        cx={0}
        cy={4.5}
        rx={6}
        ry={2}
        fill="rgba(0,0,0,0.9)"
        opacity={isTrail ? 0.5 : 0.9}
        style={{ filter: "blur(1px)" }}
      />
      {/* Brass rim ring — slightly larger than the dome. */}
      <circle cx={0} cy={0} r={5.2} fill="var(--brass-deep)" />
      <circle cx={0} cy={0} r={4.8} fill="var(--brass)" />
      {/* The dome. */}
      <circle cx={0} cy={0} r={4.4} fill={`url(#${gradId})`} />
      {/* Top reflection sheen. */}
      <circle cx={0} cy={0} r={4.4} fill="url(#pegGlossGrad)" opacity={0.55} />
      {/* Crown specular. */}
      <ellipse cx={-1.4} cy={-1.7} rx={1.6} ry={0.85} fill="rgba(255,255,255,0.95)" />
      {/* Score-hit halo — one-shot pulse on score increase. Size escalates
          with the magnitude of the jump (subtle/explosive/legendary). */}
      {pulseKey > 0 && (
        <circle
          key={pulseKey}
          className={haloAnim}
          cx={0}
          cy={0}
          r={5.2}
          fill="none"
          stroke={haloStroke}
          strokeWidth={haloWidth}
          style={{ transformOrigin: "0 0", transformBox: "fill-box" }}
        />
      )}
      <defs>
        <radialGradient id="pegGlossGrad" cx="40%" cy="25%" r="60%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.75)" />
          <stop offset="55%" stopColor="transparent" />
        </radialGradient>
      </defs>
    </g>
  );
}
