"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { schedule } from "@/lib/scheduler";
import { LaurelBadge } from "@/ui/primitives/LaurelBadge";
import { SparkBurst } from "@/ui/primitives/SparkBurst";
import type { PeggingFlashAttrs } from "@/lib/eventIntensity";

interface Props {
  caption: string | null;
  score: string | null;
  isViewerScore: boolean;
  attrs: PeggingFlashAttrs | null;
}

/**
 * Scoring flash — three visual tiers driven by `attrs.intensity`:
 *
 *   subtle      Brass pill with caption-only or caption + small score.
 *               ~2200 ms hold. Default for go and minimal plays.
 *   satisfying  Pill + ember bloom layer behind + 6-spark burst from
 *               centre. ~3000 ms hold.
 *   explosive   Larger pill + brass bloom ring + 14-18 spark burst with
 *               pre-burst anticipation. ~3800 ms hold.
 *
 * Layout inside the pill is ALWAYS vertical-stacked:
 *   [ CAPTION  (micro-caps, brass-dark) ]
 *   [   LAUREL-WRAPPED SCORE NUMBER     ]
 *
 * Fixed min/max-width per tier means every flash in a given tier has a
 * consistent footprint — no more wandering pill widths from long combo
 * captions like "Three of a kind".
 *
 * Specials (orthogonal to base tier):
 *   isThirtyOne  Brass "31" pip perches OUTSIDE the pill on its top-right.
 *                Rendered as a sibling of the medallion in an
 *                overflow-visible wrapper so the pill's overflow-hidden
 *                (needed for shimmer) doesn't clip it.
 *   isQuad       Escalates the burst within the explosive tier (18
 *                sparks at radius 150).
 *
 * CLAUDE.md INV-12: scoped to the Stage zone via `absolute inset-0`.
 */
export function PeggingScoreFlash({
  caption,
  score,
  isViewerScore,
  attrs,
}: Props): React.ReactNode {
  const [shown, setShown] = useState(false);
  const lastKeyRef = useRef<string | null>(null);
  const cancelRef = useRef<{ cancel: () => void } | null>(null);

  const effectiveTier =
    attrs && attrs.isThirtyOne && attrs.intensity === "subtle"
      ? "satisfying"
      : attrs?.intensity ?? "subtle";

  const holdMs =
    effectiveTier === "explosive" ? 3800
      : effectiveTier === "satisfying" ? 3000
      : 2200;

  // Key the flash off the visible content + tier so we re-trigger when any of
  // them changes (and re-mount via AnimatePresence with a stable key).
  const contentKey = caption !== null
    ? `${caption}|${score ?? ""}|${effectiveTier}|${attrs?.isQuad ? "q" : ""}|${attrs?.isThirtyOne ? "31" : ""}`
    : null;

  useEffect(() => {
    if (contentKey && contentKey !== lastKeyRef.current) {
      lastKeyRef.current = contentKey;
      setShown(true);
      if (cancelRef.current) cancelRef.current.cancel();
      cancelRef.current = schedule(() => setShown(false), holdMs);
    }
    return () => {
      if (cancelRef.current) {
        cancelRef.current.cancel();
        cancelRef.current = null;
      }
    };
  }, [contentKey, holdMs]);

  if (!attrs || !caption) {
    return <AnimatePresence>{null}</AnimatePresence>;
  }

  return (
    <AnimatePresence>
      {shown ? (
        <motion.div
          key={contentKey ?? "flash"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="pointer-events-none absolute inset-0 z-30 grid place-items-center px-4"
        >
          {effectiveTier === "explosive" || effectiveTier === "legendary" ? (
            <ExplosiveBurst
              caption={caption}
              score={score}
              isViewerScore={isViewerScore}
              isThirtyOne={attrs.isThirtyOne}
              isQuad={attrs.isQuad}
            />
          ) : (
            <Medallion
              caption={caption}
              score={score}
              isViewerScore={isViewerScore}
              isThirtyOne={attrs.isThirtyOne}
              tier={effectiveTier}
            />
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------------------
// Subtle + satisfying: stacked caption + (optional) laurel-wrapped score.
// Satisfying tier layers in an ember bloom + 6-spark burst.
// ---------------------------------------------------------------------------

function Medallion({
  caption,
  score,
  isViewerScore,
  isThirtyOne,
  tier,
}: {
  caption: string;
  score: string | null;
  isViewerScore: boolean;
  isThirtyOne: boolean;
  tier: "subtle" | "satisfying";
}): React.ReactNode {
  return (
    <>
      {/* Subtle dark vignette behind the plaque. */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0, scale: 0.75 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute size-[360px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0.18) 35%, transparent 65%)",
        }}
      />

      {/* Satisfying tier: ember bloom behind the plaque. */}
      {tier === "satisfying" ? (
        <motion.div
          aria-hidden
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: [0, 0.85, 0.55], scale: [0.7, 1.1, 1] }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute size-[280px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(245,217,138,0.40) 0%, rgba(255,200,120,0.15) 45%, transparent 75%)",
            mixBlendMode: "screen",
          }}
        />
      ) : null}

      {/* Satisfying tier: small spark burst from the medallion centre. */}
      {tier === "satisfying" ? (
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ width: 180, height: 180 }}
        >
          <SparkBurst
            count={6}
            radius={70}
            duration={1100}
            size={4}
            seed={caption.length * 17}
          />
        </div>
      ) : null}

      {/* OUTER WRAPPER — overflow visible so the 31 pip can perch outside
          the brass pill. Sibling layout: pill + pip. */}
      <motion.div
        initial={{ opacity: 0, scale: 0.6, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 1.06, y: -8 }}
        transition={{ type: "spring", stiffness: 300, damping: 16, mass: 0.7 }}
        className="relative"
      >
        {/* The brass pill — overflow-hidden so its shimmer sweep clips. */}
        <div
          className={`${isViewerScore ? "surface-brass" : "surface-brass-dark"} brass-lit-edge relative overflow-hidden rounded-3xl`}
          style={{
            minWidth: 220,
            maxWidth: 300,
            paddingInline: 24,
            paddingBlock: 12,
            boxShadow:
              "0 26px 48px -14px rgba(0,0,0,0.9)," +
              "0 10px 22px -6px rgba(0,0,0,0.7)," +
              "inset 0 1px 0 rgba(255,235,180,0.6)," +
              "inset 0 -3px 4px rgba(0,0,0,0.5)," +
              "0 0 0 1px rgba(74,58,24,0.9)",
          }}
        >
          {/* Brass shimmer sweep. */}
          <motion.div
            aria-hidden
            initial={{ x: "-130%" }}
            animate={{ x: "220%" }}
            transition={{ duration: 0.9, ease: "easeOut", delay: 0.18 }}
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.55) 48%, rgba(255,235,180,0.35) 52%, transparent 65%)",
              mixBlendMode: "overlay",
            }}
          />

          <FlashContent caption={caption} score={score} scoreSize={32} />
        </div>

        {/* 31 pip — sibling of the pill, sits outside its top-right. */}
        {isThirtyOne ? <ThirtyOnePip /> : null}
      </motion.div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Explosive: bigger pill, brass bloom ring, anticipation scale-up, sparks
// radiating outward.
// ---------------------------------------------------------------------------

function ExplosiveBurst({
  caption,
  score,
  isViewerScore,
  isThirtyOne,
  isQuad,
}: {
  caption: string;
  score: string | null;
  isViewerScore: boolean;
  isThirtyOne: boolean;
  isQuad: boolean;
}): React.ReactNode {
  const sparkCount = isQuad ? 18 : 14;
  const sparkRadius = isQuad ? 150 : 120;

  return (
    <>
      {/* Deep vignette. */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.15 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute size-[460px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(0,0,0,0.50) 0%, rgba(0,0,0,0.30) 35%, transparent 70%)",
        }}
      />

      {/* Brass bloom ring. */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: [0, 0.95, 0.6], scale: [0.5, 1.15, 1] }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.18 }}
        className="pointer-events-none absolute size-[320px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(245,217,138,0.45) 0%, rgba(255,200,120,0.18) 45%, transparent 75%)",
          mixBlendMode: "screen",
        }}
      />

      {/* OUTER WRAPPER — anticipation scale-up + sibling-mounted 31 pip. */}
      <motion.div
        initial={{ opacity: 0, scale: 0.4, y: 12 }}
        animate={{ opacity: 1, scale: [0.4, 1.08, 1], y: 0 }}
        exit={{ opacity: 0, scale: 1.06, y: -10 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: 0.18 }}
        className="relative"
      >
        {/* The brass pill — bigger than the subtle/satisfying medallion. */}
        <div
          className={`${isViewerScore ? "surface-brass" : "surface-brass-dark"} brass-lit-edge relative overflow-hidden rounded-3xl`}
          style={{
            minWidth: 260,
            maxWidth: 340,
            paddingInline: 28,
            paddingBlock: 18,
            boxShadow:
              "0 30px 60px -16px rgba(0,0,0,0.95)," +
              "0 14px 28px -8px rgba(0,0,0,0.8)," +
              "inset 0 1px 0 rgba(255,235,180,0.7)," +
              "inset 0 -3px 4px rgba(0,0,0,0.55)," +
              "0 0 0 1px rgba(74,58,24,0.95)",
          }}
        >
          <FlashContent caption={caption} score={score} scoreSize={42} laurelSize="md" />
        </div>

        {/* Spark burst — fires from the centre of the wrapper, sparks
            extend past the brass pill's edges thanks to overflow-visible. */}
        <div className="pointer-events-none absolute inset-0">
          <SparkBurst
            count={sparkCount}
            radius={sparkRadius}
            duration={1400}
            size={5}
            seed={caption.length * 31 + sparkCount}
          />
        </div>

        {/* 31 pip — sibling, top-right corner badge. */}
        {isThirtyOne ? <ThirtyOnePip /> : null}
      </motion.div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Stacked content inside the pill: micro-caps caption above the laurel-
// wrapped score number. Score row is omitted when score is null (Go event).
// ---------------------------------------------------------------------------

function FlashContent({
  caption,
  score,
  scoreSize,
  laurelSize = "sm",
}: {
  caption: string;
  score: string | null;
  scoreSize: number;
  laurelSize?: "sm" | "md";
}): React.ReactNode {
  return (
    <div className="relative flex flex-col items-center gap-1.5">
      <span
        className="text-engraved text-center"
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 11,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          color: "rgba(26,15,8,0.72)",
          lineHeight: 1.15,
        }}
      >
        {caption}
      </span>
      {score ? (
        <LaurelBadge size={laurelSize}>
          <span
            className="text-engraved tabular-nums text-[#1a0f08]"
            style={{
              fontFamily: "var(--font-italic)",
              fontStyle: "italic",
              fontWeight: 700,
              fontSize: scoreSize,
              letterSpacing: "0.005em",
              lineHeight: 1,
              padding: "2px 0",
            }}
          >
            {score}
          </span>
        </LaurelBadge>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 31 pip — perches OUTSIDE the brass pill on its top-right. Rendered as a
// sibling of the pill inside an overflow-visible wrapper, so the pill's
// overflow-hidden (needed for shimmer) doesn't clip it.
// ---------------------------------------------------------------------------

function ThirtyOnePip(): React.ReactNode {
  return (
    <motion.div
      aria-hidden
      initial={{ opacity: 0, scale: 0.4, rotate: -12 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ type: "spring", stiffness: 360, damping: 18, delay: 0.32 }}
      className="surface-brass brass-lit-edge absolute -right-3 -top-3 grid h-10 w-10 place-items-center rounded-full"
      style={{
        boxShadow:
          "0 4px 10px rgba(0,0,0,0.6), 0 0 0 1px rgba(74,58,24,0.9), inset 0 1px 0 rgba(255,235,180,0.7)",
      }}
    >
      <span
        className="text-engraved tabular-nums text-[#1a0f08]"
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          fontSize: 14,
          lineHeight: 1,
        }}
      >
        31
      </span>
    </motion.div>
  );
}
