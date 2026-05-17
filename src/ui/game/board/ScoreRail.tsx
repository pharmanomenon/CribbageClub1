"use client";

import { useEffect, useRef, useState } from "react";
import type { Seat } from "@/engine/types";
import { schedule } from "@/lib/scheduler";
import { usePrevious } from "@/ui/hooks/usePrevious";

interface Props {
  seat: Seat;
  isViewer: boolean;
  isDealer: boolean;
  isTurn: boolean;
  score: number;
  name: string;
}

/**
 * Brass nameplate (POLISH §4.5). Machined-brass plaque + chip avatar +
 * dealer crown + pulsing turn-dot + engraved Cormorant score numeral.
 *
 * Score changes drive two emphasis layers:
 *   - Numeral .animate-score-pop on every score change (small scale wobble).
 *   - Brass rail-pulse overlay when the delta ≥ 6 (big pegging combos /
 *     hand counts) — a one-shot brass radial gradient that fades up the
 *     whole plaque briefly.
 */
export function ScoreRail({
  seat,
  isViewer,
  isDealer,
  isTurn,
  score,
  name,
}: Props): React.ReactNode {
  void seat;
  const prevScore = usePrevious(score);
  const [popKey, setPopKey] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const cancelRef = useRef<{ cancel: () => void } | null>(null);

  useEffect(() => {
    if (prevScore === undefined) return;
    if (score <= prevScore) return;
    setPopKey((k) => k + 1);
    if (score - prevScore >= 6) setPulseKey((k) => k + 1);
    if (cancelRef.current) cancelRef.current.cancel();
    cancelRef.current = schedule(() => {
      cancelRef.current = null;
    }, 1500);
  }, [score, prevScore]);

  useEffect(() => {
    return () => {
      if (cancelRef.current) {
        cancelRef.current.cancel();
        cancelRef.current = null;
      }
    };
  }, []);

  return (
    <div
      className={`surface-brass brass-lit-edge elevation-low relative flex min-w-0 items-center gap-1 overflow-hidden rounded-full px-2 py-1.5 ${
        isTurn ? "glow-warm" : ""
      }`}
    >
      {/* Brass rail-pulse overlay — fires for delta ≥ 6. Pure CSS one-shot
          via key bump. Scoped to this rail, never reaches the felt. */}
      {pulseKey > 0 ? (
        <span
          key={pulseKey}
          aria-hidden
          className="animate-brass-rail-pulse pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(255,235,180,0.55) 0%, rgba(245,217,138,0.30) 45%, transparent 75%)",
            mixBlendMode: "screen",
          }}
        />
      ) : null}

      <div
        className="relative size-7 shrink-0 rounded-full"
        style={{
          background: isViewer
            ? "radial-gradient(circle at 35% 30%, #5a8bdc, var(--chip-blue) 50%, #15346f 100%)"
            : "radial-gradient(circle at 35% 30%, #e25563, var(--chip-red) 50%, #6b1018 100%)",
          boxShadow:
            "inset 0 1px 1px rgba(255,255,255,0.45), inset 0 -1px 1px rgba(0,0,0,0.5), 0 0 0 1px var(--brass-hi), 0 1px 2px rgba(0,0,0,0.4)",
        }}
      >
        <span
          className="absolute inset-0 grid place-items-center text-[13px] font-bold text-white"
          style={{ fontFamily: "var(--font-display)", textShadow: "0 1px 1px rgba(0,0,0,0.65)" }}
        >
          {isViewer ? "Y" : "B"}
        </span>
      </div>
      <span
        className="text-engraved relative flex-1 min-w-0 truncate font-semibold text-[#1a0f08]"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: 13,
          letterSpacing: "0.02em",
          lineHeight: 1.1,
        }}
      >
        {name}
      </span>
      {isDealer ? (
        <svg width="12" height="10" viewBox="0 0 11 9" aria-label="Dealer" className="relative">
          <defs>
            <linearGradient id={`dealerCrown-${isViewer ? "v" : "o"}`} x1="0" y1="0" x2="0" y2="100%">
              <stop offset="0%" stopColor="var(--brass-deep)" />
              <stop offset="100%" stopColor="var(--brass-shadow)" />
            </linearGradient>
          </defs>
          <path
            d="M1 8 L2 2 L4 5 L5.5 1 L7 5 L9 2 L10 8 Z"
            fill={`url(#dealerCrown-${isViewer ? "v" : "o"})`}
            stroke="rgba(0,0,0,0.45)"
            strokeWidth="0.4"
          />
        </svg>
      ) : null}
      <span
        className={`relative size-1.5 shrink-0 rounded-full ${isTurn ? "animate-turn-pulse" : ""}`}
        style={{
          backgroundColor: isTurn ? "var(--brass-hi)" : "rgba(0,0,0,0.32)",
          boxShadow: isTurn ? "0 0 4px rgba(245,217,138,0.7)" : undefined,
        }}
        aria-hidden
      />
      <span
        aria-hidden
        className="relative w-px self-stretch shrink-0"
        style={{
          background: "rgba(0,0,0,0.5)",
          boxShadow: "1px 0 0 rgba(245,217,138,0.22)",
        }}
      />
      <div
        className="relative shrink-0 rounded-md px-2 py-0.5"
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.48), rgba(0,0,0,0.62) 50%, rgba(0,0,0,0.50))",
          boxShadow:
            "inset 0 2px 3px rgba(0,0,0,0.75), inset 0 -1px 0 rgba(245,217,138,0.32), inset 0 0 0 1px rgba(20,10,4,0.70)",
        }}
      >
        <span
          key={popKey}
          className={`text-engraved-light inline-block font-bold leading-none text-[var(--ink)] ${popKey > 0 ? "animate-score-pop" : ""}`}
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 22,
            fontVariantNumeric: "tabular-nums lining-nums",
            letterSpacing: "-0.01em",
          }}
        >
          {score}
          <span
            className="ml-1 text-[10px] font-semibold opacity-55"
            style={{ letterSpacing: "0.04em" }}
          >
            /121
          </span>
        </span>
      </div>
    </div>
  );
}
