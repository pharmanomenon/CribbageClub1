"use client";

import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { SettingsOverlay } from "./SettingsOverlay";

/**
 * The persistent settings entry point — top-right of the AppShell nav.
 * Brass disc with a machined gear glyph. Tap to open the Settings modal
 * (Reset game, future items).
 */
export function SettingsButton(): React.ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="Open settings"
        onClick={() => setOpen(true)}
        className="surface-brass brass-lit-edge relative grid size-9 place-items-center rounded-full transition-transform hover:scale-105 active:scale-95"
        style={{
          boxShadow:
            "inset 0 1px 0 rgba(255,235,180,0.55), inset 0 -2px 2px rgba(0,0,0,0.55), 0 0 0 1px rgba(74,58,24,0.85), 0 2px 4px rgba(0,0,0,0.55), 0 6px 12px -4px rgba(0,0,0,0.55)",
        }}
      >
        <GearGlyph />
      </button>
      <AnimatePresence>
        {open ? <SettingsOverlay onClose={() => setOpen(false)} /> : null}
      </AnimatePresence>
    </>
  );
}

function GearGlyph(): React.ReactNode {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden
      style={{ filter: "drop-shadow(0 1px 0 rgba(245,217,138,0.35))" }}
    >
      <path
        d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"
        fill="#1a0f08"
      />
    </svg>
  );
}
