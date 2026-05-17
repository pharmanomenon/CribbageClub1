"use client";

import { useEffect } from "react";
import { usePreferences, DEFAULT_PACING } from "./usePreferences";

/**
 * Renders nothing. Loads saved prefs from localStorage once per session,
 * inside a lifecycle effect (INV-4), and mirrors the pacing preference
 * onto `<html data-pacing="...">` so the CSS kill-switch on every paced
 * keyframe takes effect immediately.
 *
 * First-mount derivation: when the persisted pacing equals the default
 * ("smooth") and the OS reports prefers-reduced-motion, we apply "instant"
 * to the html attribute WITHOUT writing it back to storage. This way the
 * user keeps a single source of truth (the OS setting) until they
 * explicitly choose a value from Settings → Animation pace.
 */
export function PreferencesHydrator(): null {
  useEffect(() => {
    usePreferences.getState().hydrate();
    const pacing = usePreferences.getState().pacing;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    const applied = pacing === DEFAULT_PACING && prefersReduced ? "instant" : pacing;
    if (typeof document !== "undefined") {
      document.documentElement.dataset.pacing = applied;
    }
    const unsub = usePreferences.subscribe((state, prev) => {
      if (state.pacing !== prev.pacing && typeof document !== "undefined") {
        document.documentElement.dataset.pacing = state.pacing;
      }
    });
    return () => unsub();
  }, []);
  return null;
}
