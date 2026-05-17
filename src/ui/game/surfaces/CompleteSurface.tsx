"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useGameStore } from "@/state/useGameStore";
import { SurfaceLayout } from "@/ui/primitives/SurfaceLayout";
import { ActionButton } from "@/ui/primitives/ActionButton";
import { LaurelBadge } from "@/ui/primitives/LaurelBadge";
import { SparkBurst } from "@/ui/primitives/SparkBurst";
import { classifyWin, type WinIntensity } from "@/lib/eventIntensity";
import { schedule } from "@/lib/scheduler";

/**
 * Climactic game-over surface. Differentiates winner (full celebration with
 * staggered spark bursts) from loser (gracious quiet) and escalates the
 * winner's celebration further for skunk / double-skunk wins.
 *
 * Sequence on mount (winner path):
 *   t=0      modal fades in; laurel + title scale in with overshoot
 *   t=300    score columns enter; skunk modifier badge (if any) lands
 *   t=520    first spark burst from the laurel centre
 *   t=900    second spark burst (skunk + double_skunk only)
 *   t=1300   third spark burst (double_skunk only)
 *   t=1500   New Game button fades in + one-shot brighten
 *
 * Loser path: same layout, no sparks, smaller laurel, "So close — try
 * another?" caption. Conserves the brass for the winner's table.
 */
export function CompleteSurface(): React.ReactNode {
  const view = useGameStore((s) => s.view)!;
  const newGame = useGameStore((s) => s.newGame);
  const opponentName = useGameStore((s) => s.opponentName);

  const viewerWon = view.winner === view.viewerSeat;
  const winnerName = viewerWon ? "You" : opponentName;
  const winnerScore =
    view.winner === "player_one" ? view.scores.player_one : view.scores.player_two;
  const loserScore =
    view.winner === "player_one" ? view.scores.player_two : view.scores.player_one;
  const winVariant: WinIntensity = classifyWin(winnerScore, loserScore);

  // Stagger the spark bursts so multiple skunk-level bursts read as a
  // sustained celebration, not a flashbulb.
  const [burst2, setBurst2] = useState(false);
  const [burst3, setBurst3] = useState(false);
  const [actionReady, setActionReady] = useState(false);

  useEffect(() => {
    if (!viewerWon) {
      const t = schedule(() => setActionReady(true), 1400);
      return () => t.cancel();
    }
    const cancels: { cancel: () => void }[] = [];
    if (winVariant !== "standard") {
      cancels.push(schedule(() => setBurst2(true), 1600));
    }
    if (winVariant === "double_skunk") {
      cancels.push(schedule(() => setBurst3(true), 2300));
    }
    cancels.push(schedule(() => setActionReady(true), 2600));
    return () => {
      for (const c of cancels) c.cancel();
    };
  }, [viewerWon, winVariant]);

  return (
    <SurfaceLayout
      stage={
        <div className="relative flex w-full max-w-[400px] flex-col items-center gap-4 px-4 text-center">
          {/* Eyebrow caption — quieter for winner (the laurel is the hero),
              softer for loser to set the tone. */}
          <motion.span
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="type-micro text-[rgba(245,217,138,0.78)]"
          >
            {viewerWon ? "VICTORY" : "GAME OVER"}
          </motion.span>

          {/* Laurel + title — overshoot scale-in with subtle anticipation
              lift. Laurel is larger and brighter for the winner. */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7, y: 8 }}
            animate={{ opacity: 1, scale: [0.7, 1.06, 1], y: 0 }}
            transition={{
              duration: 1.2,
              ease: [0.16, 1, 0.3, 1],
              delay: 0.2,
            }}
            className="relative"
          >
            <LaurelBadge size="lg">
              <h2
                className="text-engraved-light text-[var(--ink)]"
                style={{
                  fontFamily: "var(--font-italic)",
                  fontStyle: "italic",
                  fontWeight: 600,
                  fontSize: viewerWon ? 42 : 36,
                  lineHeight: 1,
                  letterSpacing: "0.005em",
                  whiteSpace: "nowrap",
                }}
              >
                {winnerName} won
              </h2>
            </LaurelBadge>

            {/* First spark burst — fires from the laurel centre after the
                title settles. Winner only. */}
            {viewerWon ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.9, duration: 0.18 }}
                className="pointer-events-none absolute inset-0"
              >
                <SparkBurst
                  count={14}
                  radius={150}
                  duration={1500}
                  size={5}
                  seed={winnerScore * 13 + loserScore}
                />
              </motion.div>
            ) : null}

            {/* Second and third bursts — offset for skunk / double-skunk.
                Each rendered with its own seed so the constellations differ. */}
            {viewerWon && burst2 ? (
              <div className="pointer-events-none absolute inset-0">
                <SparkBurst
                  count={12}
                  radius={130}
                  duration={1450}
                  size={4}
                  seed={loserScore * 47 + 11}
                />
              </div>
            ) : null}
            {viewerWon && burst3 ? (
              <div className="pointer-events-none absolute inset-0">
                <SparkBurst
                  count={10}
                  radius={110}
                  duration={1400}
                  size={4}
                  seed={loserScore * 91 + 7}
                />
              </div>
            ) : null}
          </motion.div>

          {/* Brass divider rule. */}
          <motion.div
            initial={{ opacity: 0, scaleX: 0.4 }}
            animate={{ opacity: 1, scaleX: 1 }}
            transition={{ duration: 0.75, ease: "easeOut", delay: 0.6 }}
            className="h-px w-32 rounded-full origin-center"
            style={{
              background:
                "linear-gradient(90deg, transparent, var(--brass-hi), transparent)",
            }}
            aria-hidden
          />

          {/* Skunk modifier badge (winner only, non-standard win). */}
          {viewerWon && winVariant !== "standard" ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.7, y: -4 }}
              animate={{ opacity: 1, scale: [0.7, 1.08, 1], y: 0 }}
              transition={{
                duration: 0.95,
                ease: [0.16, 1, 0.3, 1],
                delay: 0.7,
              }}
              className={`surface-${winVariant === "double_skunk" ? "brass" : "brass-dark"} brass-lit-edge type-micro relative rounded-full px-4 py-1.5 text-[#1a0f08]`}
              style={{
                boxShadow:
                  "0 10px 22px -6px rgba(0,0,0,0.8), 0 0 0 1px rgba(74,58,24,0.9), inset 0 1px 0 rgba(255,235,180,0.65)",
                letterSpacing: "0.14em",
              }}
            >
              {winVariant === "double_skunk" ? "WITH A DOUBLE SKUNK" : "WITH A SKUNK"}
            </motion.div>
          ) : null}

          {/* Loser caption — gracious quiet, sets up the New Game button. */}
          {!viewerWon ? (
            <motion.p
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.7 }}
              className="text-engraved-light text-[var(--ink-dim)] italic"
              style={{ fontFamily: "var(--font-italic)", fontSize: 16 }}
            >
              So close — try another?
            </motion.p>
          ) : null}

          {/* Score columns. Winner's column is enlarged + glowing; loser's
              dimmed. */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.8 }}
            className="surface-walnut inset-brass-edge mt-2 flex w-full items-center justify-around rounded-xl px-4 py-3"
          >
            <ScoreColumn
              label="You"
              score={view.scores[view.viewerSeat]}
              winner={viewerWon}
            />
            <div className="h-12 w-px bg-[rgba(245,217,138,0.3)]" />
            <ScoreColumn
              label={opponentName}
              score={
                view.scores[
                  view.viewerSeat === "player_one" ? "player_two" : "player_one"
                ]
              }
              winner={!viewerWon}
            />
          </motion.div>
        </div>
      }
      hand={null}
      action={
        // The New Game button fades in after the celebration so the user's
        // eye lands on it last, intentionally.
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: actionReady ? 1 : 0, scale: actionReady ? [1, 1.06, 1] : 1 }}
          transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        >
          <ActionButton
            label="New game"
            enabled={actionReady}
            onClick={() => void newGame()}
            idleHint={actionReady}
          />
        </motion.div>
      }
    />
  );
}

function ScoreColumn({
  label,
  score,
  winner,
}: {
  label: string;
  score: number;
  winner: boolean;
}): React.ReactNode {
  return (
    <div className="flex flex-col items-center gap-1">
      <span
        className={`type-micro-sm ${winner ? "text-[var(--brass-hi)]" : "text-[var(--ink-faint)]"}`}
      >
        {label}
      </span>
      <span
        className={`type-hero text-engraved-light ${winner ? "text-[var(--ink)]" : "text-[var(--ink-dim)]"}`}
        style={{
          fontSize: winner ? 40 : 28,
          textShadow: winner
            ? "0 0 14px rgba(245,217,138,0.45), 0 1px 0 rgba(0,0,0,0.6)"
            : undefined,
        }}
      >
        {score}
      </span>
    </div>
  );
}
