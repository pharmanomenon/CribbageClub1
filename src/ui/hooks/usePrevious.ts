"use client";

import { useEffect, useRef } from "react";

/**
 * Returns the value passed on the previous render. Returns `undefined` on the
 * first render. Used by pacing-layer components that compare current to prior
 * value to detect a transition (peg score increment, hand re-deal, etc.).
 */
export function usePrevious<T>(value: T): T | undefined {
  const ref = useRef<T | undefined>(undefined);
  useEffect(() => {
    ref.current = value;
  });
  return ref.current;
}
