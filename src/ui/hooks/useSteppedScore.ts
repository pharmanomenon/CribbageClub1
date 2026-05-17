"use client";

import { useEffect, useRef, useState } from "react";
import { schedule } from "@/lib/scheduler";
import { usePreferences } from "@/state/usePreferences";

/**
 * Drives the visual position of a single score peg with the cribbage
 * "leap then advance" rhythm.
 *
 *   isFront = false (trail peg)
 *     Visual snaps to the new target after `delayMs`. The peg's own CSS
 *     transition (~350 ms ease-out) renders the leap from old to new
 *     position in a single fluid motion.
 *
 *   isFront = true (front peg)
 *     After `delayMs`, the visual advances ONE hole every `msPerHole` ms
 *     until it reaches the target. Caller flips its CSS transition to a
 *     short `linear` during stepping so each hole briefly settles before
 *     the next step fires — the eye reads the count.
 *
 * Returns:
 *   visual    — the rendered score the peg should be drawn at right now
 *   stepping  — true while front-peg stepping is in progress (caller uses
 *               this to swap transition CSS to a short linear)
 *
 * Cancels all pending timers on unmount or on a new target arriving mid-
 * sequence — INV-9 safe via `lib/scheduler.schedule`. When the user has
 * `pacing === "instant"`, the visual jumps straight to target with no
 * delay and no stepping (matches the rest of the pacing layer's escape
 * hatch).
 */
export function useSteppedScore(
  target: number,
  isFront: boolean,
  delayMs: number,
  msPerHole: number,
): { visual: number; stepping: boolean } {
  const [visual, setVisual] = useState(target);
  const visualRef = useRef(target);
  const prevTargetRef = useRef(target);
  const cancelRef = useRef<{ cancel: () => void } | null>(null);
  visualRef.current = visual;

  useEffect(() => {
    const prev = prevTargetRef.current;
    prevTargetRef.current = target;
    if (target === prev) return;

    if (cancelRef.current) {
      cancelRef.current.cancel();
      cancelRef.current = null;
    }

    if (usePreferences.getState().pacing === "instant") {
      visualRef.current = target;
      setVisual(target);
      return;
    }

    if (!isFront) {
      // Trail peg: single jump after delay. CSS handles the visual leap.
      cancelRef.current = schedule(() => {
        visualRef.current = target;
        setVisual(target);
        cancelRef.current = null;
      }, delayMs);
      return;
    }

    // Front peg: walk hole-by-hole from current visual to target.
    const advance = () => {
      const next = visualRef.current + 1;
      if (next > target) {
        cancelRef.current = null;
        return;
      }
      visualRef.current = next;
      setVisual(next);
      cancelRef.current = schedule(advance, msPerHole);
    };
    cancelRef.current = schedule(advance, delayMs);
  }, [target, isFront, delayMs, msPerHole]);

  useEffect(() => {
    return () => {
      if (cancelRef.current) {
        cancelRef.current.cancel();
        cancelRef.current = null;
      }
    };
  }, []);

  return { visual, stepping: visual !== target };
}
