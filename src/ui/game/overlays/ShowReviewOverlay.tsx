"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { CardId, ScoringComponent, ScoringResult } from "@/engine/types";
import { LaurelBadge } from "@/ui/primitives/LaurelBadge";
import { PlayingCard } from "@/ui/primitives/PlayingCard";
import { SparkBurst } from "@/ui/primitives/SparkBurst";
import { useRevealSequence } from "@/ui/hooks/useRevealSequence";
import { classifyShowResult, type Intensity } from "@/lib/eventIntensity";
import { schedule } from "@/lib/scheduler";
import { usePreferences } from "@/state/usePreferences";

/**
 * The show-count review modal — TRUE full-viewport popup with the entire
 * game blurred behind it (deliberate departure from CLAUDE.md INV-12 for
 * the show review only, because the count is a ceremonial moment that
 * earns a real modal).
 *
 * Morphs internally between three modes so the user never bounces back to
 * the play screen between counts: breakdown, count_cta, waiting.
 *
 * During breakdown mode, each scoring component reveals one at a time and
 * the laurel score ticks UP to the new running total alongside that row's
 * entrance. Engine emits components in order fifteens → pairs → runs →
 * flush → nobs, which we honour. The Next button stays disabled until the
 * sequence is done. When pacing="instant", the sequence jumps to its
 * final step immediately and everything is visible at once.
 *
 * The felt panel inside the laurel is treated as a "score stage":
 *  - Ambient warm-bloom is always present so the panel never reads as
 *    empty.
 *  - A brass light sweeps across once on mount to signal scoring is
 *    beginning.
 *  - A soft settle bloom fades in when the final tick lands.
 */

interface BreakdownMode {
  kind: "breakdown";
  result: ScoringResult;
  onNext: () => void;
}
interface CountCtaMode {
  kind: "count_cta";
  onCount: () => void;
  ctaLabel: string;
  prompt: string;
}
interface WaitingMode {
  kind: "waiting";
  prompt: string;
}
export type ShowOverlayMode = BreakdownMode | CountCtaMode | WaitingMode;

interface Props {
  title: string;
  cards: readonly CardId[];
  starter: CardId | null;
  mode: ShowOverlayMode;
}

export function ShowReviewOverlay({
  title,
  cards,
  starter,
  mode,
}: Props): React.ReactNode {
  const isBreakdown = mode.kind === "breakdown";
  const componentCount = isBreakdown ? mode.result.components.length : 0;
  const isEmpty = componentCount === 0;
  const showAttrs = isBreakdown
    ? classifyShowResult(mode.result)
    : { intensity: "subtle" as Intensity, isPerfect29: false };
  const intensity = showAttrs.intensity;
  const isExplosiveOrLegendary =
    intensity === "explosive" || intensity === "legendary";
  const isLegendary = intensity === "legendary";
  const pacing = usePreferences((s) => s.pacing);
  const isInstant = pacing === "instant";

  // For explosive / legendary hands, withhold the LAST category and tick
  // it after a "drumroll" shimmer beat. Builds anticipation; the final
  // score lands with weight.
  const drumrollEnabled = isExplosiveOrLegendary && componentCount >= 2 && !isInstant;
  const drumrollMs = isLegendary ? 1300 : 750;

  // Sequence reveals categories 0 .. (componentCount - 1 if drumroll else componentCount).
  const sequenceSteps = drumrollEnabled
    ? componentCount - 1
    : isEmpty
      ? 1
      : componentCount;
  const msPerStep = isEmpty ? 1400 : 900;
  const { step, done: sequenceDone } = useRevealSequence(
    sequenceSteps,
    msPerStep,
    isBreakdown,
  );

  // After the sequence completes (and we're in drumroll mode), wait
  // `drumrollMs` then reveal the final category — the score ticks to total.
  const [finalTickDone, setFinalTickDone] = useState(false);
  const drumrollCancelRef = useRef<{ cancel: () => void } | null>(null);
  useEffect(() => {
    if (!isBreakdown) {
      setFinalTickDone(false);
      return;
    }
    if (!drumrollEnabled) {
      setFinalTickDone(true);
      return;
    }
    if (!sequenceDone) {
      setFinalTickDone(false);
      return;
    }
    setFinalTickDone(false);
    if (drumrollCancelRef.current) drumrollCancelRef.current.cancel();
    drumrollCancelRef.current = schedule(() => {
      setFinalTickDone(true);
      drumrollCancelRef.current = null;
    }, drumrollMs);
    return () => {
      if (drumrollCancelRef.current) {
        drumrollCancelRef.current.cancel();
        drumrollCancelRef.current = null;
      }
    };
  }, [sequenceDone, drumrollEnabled, drumrollMs, isBreakdown]);

  // Effective revealed count: during drumroll hold, last component is hidden.
  const revealedCount =
    drumrollEnabled && !finalTickDone ? step : isBreakdown ? componentCount : 0;
  const drumming = drumrollEnabled && sequenceDone && !finalTickDone;

  // Running cumulative score — laurel CountUp tracks this directly.
  const cumulativeScore = isBreakdown
    ? mode.result.components.slice(0, revealedCount).reduce((s, c) => s + c.points, 0)
    : 0;

  const done = !isBreakdown || (sequenceDone && (!drumrollEnabled || finalTickDone));
  const nextEnabled = !isBreakdown || done;
  const visibleComponents = isBreakdown
    ? mode.result.components.slice(0, revealedCount)
    : [];

  const titleBadge = isLegendary
    ? showAttrs.isPerfect29
      ? "PERFECT HAND"
      : "OUTSTANDING HAND"
    : null;

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24 }}
      style={{
        backdropFilter: "blur(14px) saturate(0.7) brightness(0.55)",
        WebkitBackdropFilter: "blur(14px) saturate(0.7) brightness(0.55)",
        backgroundColor: "rgba(10, 6, 4, 0.55)",
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -6 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
        className="surface-walnut inset-brass-frame relative flex w-full max-w-[440px] flex-col items-center gap-5 rounded-3xl px-6 pb-7 pt-6"
      >
        {/* Brass ember bloom — only during breakdown celebration. */}
        {isBreakdown ? (
          <div
            aria-hidden
            className="animate-warm-bloom pointer-events-none absolute left-1/2 top-1/2 size-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(245,217,138,0.30) 0%, rgba(255,200,120,0.10) 40%, transparent 72%)",
              mixBlendMode: "screen",
            }}
          />
        ) : null}

        {/* Title — micro caps, animates per which. Legendary hands replace
            the title with a brass badge ("PERFECT HAND" / "OUTSTANDING HAND")
            once the score settles. */}
        <AnimatePresence mode="wait" initial={false}>
          {done && titleBadge ? (
            <motion.div
              key="legendary-title"
              initial={{ opacity: 0, scale: 0.84, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ type: "spring", stiffness: 320, damping: 20 }}
              className="surface-brass brass-lit-edge type-micro relative rounded-full px-4 py-1 text-[#1a0f08]"
              style={{
                boxShadow:
                  "0 8px 20px -6px rgba(0,0,0,0.7), 0 0 0 1px rgba(74,58,24,0.85), inset 0 1px 0 rgba(255,235,180,0.6)",
                letterSpacing: "0.12em",
              }}
            >
              {titleBadge}
            </motion.div>
          ) : (
            <motion.span
              key={title}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.18 }}
              className="type-micro relative text-[rgba(245,217,138,0.84)]"
            >
              {title}
            </motion.span>
          )}
        </AnimatePresence>

        {/* Cards being counted — cross-fade when which changes. */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={cards.map(String).join("-") + (starter ?? "x")}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.22 }}
            className="relative flex items-end justify-center gap-1"
          >
            {cards.map((id) => (
              <PlayingCard key={id} cardId={id} size="sm" />
            ))}
            {starter !== null && (
              <div className="ml-2" style={{ transform: "rotate(-6deg)" }}>
                <PlayingCard cardId={starter} size="sm" />
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Centre area — the "score stage" felt panel during breakdown, or a
            prompt during count_cta / waiting. */}
        <div className="relative flex min-h-[120px] w-full flex-col items-center justify-center">
          <AnimatePresence mode="wait" initial={false}>
            {isBreakdown ? (
              <motion.div
                key="breakdown-score"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ type: "spring", stiffness: 320, damping: 20 }}
                className="surface-felt inset-felt-well relative overflow-hidden rounded-2xl px-10 py-5"
              >
                {/* Ambient warm-bloom — always present so the felt never
                    reads as empty even before the first tick. */}
                <div
                  aria-hidden
                  className="animate-warm-bloom pointer-events-none absolute left-1/2 top-1/2 size-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(245,217,138,0.22) 0%, rgba(255,200,120,0.08) 50%, transparent 78%)",
                    mixBlendMode: "screen",
                  }}
                />

                {/* Brass shimmer sweep — single one-shot pass on overlay
                    open. Signals "scoring begins" while the first row is
                    appearing below. */}
                <motion.div
                  aria-hidden
                  initial={{ x: "-130%" }}
                  animate={{ x: "230%" }}
                  transition={{ duration: 1.3, ease: "easeOut" }}
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(105deg, transparent 38%, rgba(255,235,180,0.32) 50%, transparent 62%)",
                    mixBlendMode: "overlay",
                  }}
                />

                {/* Drumroll shimmer — fires during the final-tick hold for
                    explosive / legendary hands. Single bright pass across
                    the felt panel to build tension. */}
                {drumming ? (
                  <motion.div
                    key="drumroll"
                    aria-hidden
                    initial={{ x: "-100%", opacity: 0 }}
                    animate={{ x: "100%", opacity: [0, 0.8, 0] }}
                    transition={{
                      duration: drumrollMs / 1000,
                      ease: "easeOut",
                    }}
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(105deg, transparent 32%, rgba(255,235,180,0.55) 50%, transparent 68%)",
                      mixBlendMode: "overlay",
                    }}
                  />
                ) : null}

                {/* Final-settle bloom — fades in when the last tick lands
                    and stays at a soft rest opacity. Size + opacity scale
                    with intensity tier. */}
                <AnimatePresence>
                  {done ? (
                    <motion.div
                      key="settle-bloom"
                      aria-hidden
                      initial={{ opacity: 0, scale: 0.78 }}
                      animate={{
                        opacity: [
                          0,
                          1,
                          isLegendary ? 0.75 : isExplosiveOrLegendary ? 0.65 : 0.55,
                        ],
                        scale: [0.78, 1.14, 1.04],
                      }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                      style={{
                        width: isLegendary ? 360 : isExplosiveOrLegendary ? 320 : 260,
                        height: isLegendary ? 360 : isExplosiveOrLegendary ? 320 : 260,
                        background:
                          "radial-gradient(circle, rgba(245,217,138,0.55) 0%, rgba(245,217,138,0.20) 50%, transparent 78%)",
                        mixBlendMode: "screen",
                      }}
                    />
                  ) : null}
                </AnimatePresence>

                {/* Spark burst — fires from the laurel centre at settle for
                    explosive (10 sparks) and legendary (16 sparks, longer
                    reach). Skipped in instant pacing via CSS kill-switch. */}
                {done && isExplosiveOrLegendary ? (
                  <div
                    key={`sparks-${isLegendary ? "lg" : "md"}`}
                    className="pointer-events-none absolute inset-0 z-20"
                  >
                    <SparkBurst
                      count={isLegendary ? 16 : 10}
                      radius={isLegendary ? 180 : 130}
                      duration={1500}
                      size={isLegendary ? 5 : 4}
                      seed={mode.kind === "breakdown" ? mode.result.total * 37 : 0}
                    />
                  </div>
                ) : null}

                {/* Laurel + score — z-stacked above the ambient/shimmer/bloom
                    layers. */}
                <div className="relative z-10">
                  <LaurelBadge size="lg">
                    <span
                      className="text-engraved-light tabular-nums text-[var(--ink)]"
                      style={{
                        fontFamily: "var(--font-display)",
                        fontWeight: 700,
                        fontSize: 64,
                        lineHeight: 1,
                        letterSpacing: "-0.02em",
                        display: "block",
                        padding: "4px 0",
                        opacity: revealedCount > 0 || isEmpty ? 1 : 0,
                        transition: "opacity 220ms ease-out",
                      }}
                    >
                      <CountUp value={cumulativeScore} duration={380} />
                    </span>
                  </LaurelBadge>
                </div>
              </motion.div>
            ) : (
              <motion.p
                key={`${mode.kind}-prompt`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22 }}
                className={`type-prompt text-engraved-light max-w-[280px] text-center text-[var(--ink)] ${
                  mode.kind === "waiting" ? "animate-warm-bloom" : ""
                }`}
              >
                {mode.prompt}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Breakdown — rows reveal progressively. Reserved min-height so the
            panel doesn't jump when transitioning to/from non-breakdown modes. */}
        <div className="relative min-h-[44px] w-full">
          <AnimatePresence mode="wait" initial={false}>
            {isBreakdown ? (
              <motion.div
                key="breakdown-rows"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="mx-auto flex w-full max-w-[320px] flex-col gap-1.5"
              >
                {isEmpty ? (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.18 }}
                    className="text-center italic text-[var(--ink-faint)]"
                    style={{ fontFamily: "var(--font-italic)", fontSize: 14 }}
                  >
                    No points this hand
                  </motion.p>
                ) : (
                  visibleComponents.map((c, i) => (
                    <BreakdownRow key={`${c.kind}-${i}`} component={c} />
                  ))
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Action button. */}
        <AnimatePresence mode="wait" initial={false}>
          {mode.kind === "breakdown" ? (
            <motion.button
              key="btn-next"
              type="button"
              initial={{ opacity: 0, y: 4 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: nextEnabled ? [1, 1.08, 1] : 1,
              }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              onClick={nextEnabled ? mode.onNext : undefined}
              disabled={!nextEnabled}
              data-idle-hint={nextEnabled ? "true" : undefined}
              autoFocus
              className="surface-brass brass-lit-edge elevation-mid glow-warm type-action relative mt-1 rounded-full px-8 py-3 text-[#1a0f08] text-engraved transition-transform active:scale-95 disabled:cursor-default disabled:opacity-60"
            >
              Next
            </motion.button>
          ) : mode.kind === "count_cta" ? (
            <motion.button
              key="btn-count"
              type="button"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              onClick={mode.onCount}
              data-idle-hint="true"
              autoFocus
              className="surface-brass brass-lit-edge elevation-mid glow-warm type-action relative mt-1 rounded-full px-8 py-3 text-[#1a0f08] text-engraved transition-transform active:scale-95"
            >
              {mode.ctaLabel}
            </motion.button>
          ) : (
            <motion.div
              key="btn-waiting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="surface-brass-dark type-action relative mt-1 rounded-full px-8 py-3 text-[#1a0f08] opacity-65"
              style={{ filter: "grayscale(0.35)" }}
              aria-disabled
            >
              <span className="inline-flex items-center gap-1.5">
                Counting
                <DotPulse />
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Breakdown row — one brass-trimmed walnut chip per scoring component.
// Reveals on mount (no per-row delay; the parent's reveal sequence controls
// when each row enters).
// ---------------------------------------------------------------------------

function BreakdownRow({
  component,
}: {
  component: ScoringComponent;
}): React.ReactNode {
  return (
    <motion.div
      initial={{ opacity: 0, x: -14 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
      className="surface-walnut relative flex items-center justify-between gap-3 overflow-hidden rounded-xl px-3.5 py-2"
      style={{
        boxShadow:
          "0 0 0 1px rgba(245,217,138,0.28), inset 0 1px 0 rgba(255,235,180,0.12), inset 0 -1px 0 rgba(0,0,0,0.5), 0 3px 6px rgba(0,0,0,0.4)",
      }}
    >
      {/* Brass shimmer sweep — single light pass on entry. */}
      <motion.span
        aria-hidden
        initial={{ x: "-140%" }}
        animate={{ x: "240%" }}
        transition={{ delay: 0.1, duration: 0.7, ease: "easeOut" }}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(105deg, transparent 38%, rgba(255,235,180,0.22) 50%, transparent 62%)",
          mixBlendMode: "overlay",
        }}
      />

      <div className="relative flex items-center gap-2.5">
        {/* Brass dot list marker. */}
        <span
          aria-hidden
          className="size-2 shrink-0 rounded-full"
          style={{
            background:
              "radial-gradient(circle at 30% 30%, #ffe8b8, var(--brass) 50%, var(--brass-deep))",
            boxShadow:
              "0 0 4px rgba(245,217,138,0.6), inset 0 -0.5px 0.5px rgba(0,0,0,0.35)",
          }}
        />
        <span
          className="text-[var(--ink)]"
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 500,
            fontSize: 15,
            letterSpacing: "0.005em",
          }}
        >
          {componentLabel(component)}
        </span>
      </div>

      <span
        className="relative tabular-nums"
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 22,
          color: "var(--brass-hi)",
          letterSpacing: "-0.01em",
          lineHeight: 1,
          textShadow:
            "0 1px 0 rgba(0,0,0,0.6), 0 0 10px rgba(245,217,138,0.45)",
        }}
      >
        <span style={{ opacity: 0.6, fontSize: 14, marginRight: 1 }}>+</span>
        <CountUp value={component.points} delay={120} duration={360} />
      </span>
    </motion.div>
  );
}

function componentLabel(c: ScoringComponent): string {
  switch (c.kind) {
    case "fifteen":
      return c.points > 2 ? `Fifteens (×${c.points / 2})` : "Fifteen";
    case "pair":
      return "Pair";
    case "pair_royal":
      return "Three of a kind";
    case "double_pair_royal":
      return "Four of a kind";
    case "run":
      return `Run of ${c.length}${c.multiplicity > 1 ? ` (×${c.multiplicity})` : ""}`;
    case "flush":
      return `Flush of ${c.length}`;
    case "nobs":
      return "Nobs";
  }
}

// ---------------------------------------------------------------------------
// CountUp — animates an integer from the previous displayed value to `value`
// over `duration` ms, after an optional `delay` ms. When `value` changes
// mid-life (e.g. the laurel score ticks up step by step), each change picks
// up wherever the running display happens to be. requestAnimationFrame
// only — no setTimeout/setInterval, so INV-9 is satisfied.
// ---------------------------------------------------------------------------

function CountUp({
  value,
  delay = 0,
  duration = 400,
}: {
  value: number;
  delay?: number;
  duration?: number;
}): React.ReactNode {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const from = display;
    if (from === value) return;
    let raf = 0;
    let start: number | null = null;
    const tick = (t: number) => {
      if (start === null) start = t;
      const elapsed = t - start - delay;
      if (elapsed < 0) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // `display` intentionally NOT a dep — would loop. The `from = display`
    // snapshot captures the latest value at effect setup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, delay, duration]);

  return <>{display}</>;
}

function DotPulse(): React.ReactNode {
  return (
    <span className="inline-flex gap-0.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="inline-block size-1 rounded-full bg-[#1a0f08]"
          style={{
            animation: "warm-bloom 1.2s ease-in-out infinite",
            animationDelay: `${i * 0.15}s`,
          }}
        />
      ))}
    </span>
  );
}
