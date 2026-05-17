import type { ReactNode } from "react";

interface Props {
  stage: ReactNode;
  hand: ReactNode | null;
  action: ReactNode;
}

/**
 * The three-zone CSS grid (Stage / Hand / Action) — every game phase
 * composes through this primitive. Reifies CLAUDE.md INV-11.
 *
 *   ┌──────────────────────────────────────────────┐
 *   │ STAGE  (1fr, min-h 180, overflow-hidden)     │ ← only this varies per phase
 *   ├── wood divider ──────────────────────────────┤
 *   │ HAND   (96 px reserved on every phase)       │ ← HandRow or empty (INV-13)
 *   ├── wood divider ──────────────────────────────┤
 *   │ ACTION (60 px, right-aligned)   [action]     │ ← settings lives in AppShell now
 *   └──────────────────────────────────────────────┘
 *
 * Thin walnut/brass dividers between zones reinforce the "carved tabletop"
 * feel without breaking the felt's grid invariants. The settings gear lives
 * in the AppShell top-right corner — it's meta UI, not in-game UI.
 */
export function SurfaceLayout({ stage, hand, action }: Props): React.ReactNode {
  return (
    <div
      className="grid h-full w-full min-h-0"
      style={{ gridTemplateRows: "minmax(180px, 1fr) 1px 96px 1px 60px" }}
    >
      <div className="relative flex items-center justify-center overflow-hidden">
        {stage}
      </div>
      <div className="wood-divider" aria-hidden />
      <div className="flex items-end justify-center">{hand}</div>
      <div className="wood-divider" aria-hidden />
      <div className="flex items-center justify-end px-4 pb-2 pt-1">
        {action}
      </div>
    </div>
  );
}
