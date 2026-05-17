"use client";

import { useEffect, useRef, useState } from "react";
import { schedule } from "@/lib/scheduler";
import { usePreferences } from "@/state/usePreferences";

/**
 * True for the duration of a fresh-deal moment (the ~1.3 s window where
 * HandRow staggers 6 cards into their fanned slots). DiscardSurface uses
 * this to drive the DealDeck graphic, the prompt fade, and the HandRow
 * `dealing` prop — they all share this single source of truth.
 *
 * Initialised SYNCHRONOUSLY on first render (when handIndex is set and
 * pacing isn't instant) so the very first paint already carries the
 * animation styles. If we initialised in useEffect, the first frame would
 * show cards at their final positions and the animation would visibly
 * "snap back" to play one frame later.
 *
 * Subsequent handIndex changes (next-hand transitions) re-trigger via the
 * effect's change-detection branch.
 *
 * Cancels any scheduled cleardown on unmount or re-trigger.
 */
const DEAL_TOTAL_MS = 5 * 260 + 640 + 400; // last-card start + duration + breath = 2340

export function useDealMoment(handIndex: number | null | undefined): boolean {
  const pacing = usePreferences((s) => s.pacing);
  const [inProgress, setInProgress] = useState(
    () => handIndex !== null && handIndex !== undefined && pacing !== "instant",
  );
  const prevHandIndexRef = useRef<number | null | undefined>(handIndex);
  const cancelRef = useRef<{ cancel: () => void } | null>(null);
  const isFirstMountRef = useRef(true);

  useEffect(() => {
    const isFirst = isFirstMountRef.current;
    isFirstMountRef.current = false;

    if (isFirst) {
      if (inProgress) {
        cancelRef.current = schedule(() => {
          setInProgress(false);
          cancelRef.current = null;
        }, DEAL_TOTAL_MS);
      }
      return;
    }

    const prev = prevHandIndexRef.current;
    prevHandIndexRef.current = handIndex;
    if (handIndex === null || handIndex === undefined) return;
    if (prev === handIndex) return;
    if (pacing === "instant") return;

    if (cancelRef.current) {
      cancelRef.current.cancel();
      cancelRef.current = null;
    }
    setInProgress(true);
    cancelRef.current = schedule(() => {
      setInProgress(false);
      cancelRef.current = null;
    }, DEAL_TOTAL_MS);
    // `inProgress` intentionally omitted — first-mount branch reads it once,
    // subsequent runs don't depend on it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handIndex, pacing]);

  useEffect(() => {
    return () => {
      if (cancelRef.current) {
        cancelRef.current.cancel();
        cancelRef.current = null;
      }
    };
  }, []);

  return inProgress;
}
