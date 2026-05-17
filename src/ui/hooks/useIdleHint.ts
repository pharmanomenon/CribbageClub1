"use client";

import { useEffect, useRef, useState } from "react";
import { schedule } from "@/lib/scheduler";

/**
 * Owns its own timer with guaranteed cleanup (CLAUDE.md INV-9). After
 * `delayMs` of no `reset()` activity, `isIdle` flips to true. The pattern is
 * the canonical template for any other timer-owning hook.
 */
export function useIdleHint(delayMs: number = 6000): {
  isIdle: boolean;
  reset: () => void;
} {
  const [isIdle, setIsIdle] = useState(false);
  const cancelRef = useRef<{ cancel: () => void } | null>(null);

  const reset = () => {
    if (cancelRef.current) {
      cancelRef.current.cancel();
      cancelRef.current = null;
    }
    if (isIdle) setIsIdle(false);
    cancelRef.current = schedule(() => {
      setIsIdle(true);
      cancelRef.current = null;
    }, delayMs);
  };

  useEffect(() => {
    reset();
    return () => {
      if (cancelRef.current) {
        cancelRef.current.cancel();
        cancelRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { isIdle, reset };
}
