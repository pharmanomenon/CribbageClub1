"use client";

import { useEffect, useRef, useState } from "react";
import { schedule } from "@/lib/scheduler";
import { usePreferences } from "@/state/usePreferences";

/**
 * Drives a discrete N-step reveal sequence at a fixed cadence. Models on
 * `useIdleHint`: owns its `cancelRef`, schedules each tick via
 * `lib/scheduler.schedule`, and cancels on unmount or `restart()`. INV-9.
 *
 * `step` is 0 before the first tick; once enabled, it walks 1..totalSteps over
 * `(totalSteps * msPerStep)` ms. `done` flips true after the final step.
 *
 * When `usePreferences.pacing === "instant"`, the sequence jumps to its final
 * step immediately (no timers scheduled). The `prefers-reduced-motion` CSS
 * kill-switch handles the visual side; this hook handles the gating side
 * (e.g. show overlay's Next button stays disabled until `done`).
 */
export function useRevealSequence(
  totalSteps: number,
  msPerStep: number,
  enabled: boolean,
): { step: number; done: boolean; restart: () => void } {
  const pacing = usePreferences((s) => s.pacing);
  const [step, setStep] = useState(0);
  const cancelRef = useRef<{ cancel: () => void } | null>(null);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const cancel = () => {
    if (cancelRef.current) {
      cancelRef.current.cancel();
      cancelRef.current = null;
    }
  };

  const scheduleNext = (next: number) => {
    if (next > totalSteps) return;
    cancelRef.current = schedule(() => {
      cancelRef.current = null;
      setStep(next);
      if (next < totalSteps) scheduleNext(next + 1);
    }, msPerStep);
  };

  const run = () => {
    cancel();
    if (totalSteps <= 0) {
      setStep(0);
      return;
    }
    if (pacing === "instant") {
      setStep(totalSteps);
      return;
    }
    setStep(0);
    scheduleNext(1);
  };

  const restart = () => {
    if (enabledRef.current) run();
  };

  useEffect(() => {
    if (!enabled) {
      cancel();
      setStep(0);
      return;
    }
    run();
    return cancel;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, totalSteps, msPerStep, pacing]);

  return { step, done: step >= totalSteps, restart };
}
