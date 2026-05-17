import type { Phase } from "@/engine/types";
import { PhaseChip } from "./PhaseChip";

interface Props {
  phase: Phase;
  handIndex: number;
  opponentName: string;
}

export function HeaderStrip({ phase, handIndex, opponentName }: Props): React.ReactNode {
  return (
    // pl-9 / pr-9 indent past the 28-px brass corner scrolls in the plate's
    // top corners so the phase chip and meta text never collide with them.
    <header className="flex h-7 shrink-0 items-center justify-between gap-3 pl-9 pr-9">
      <PhaseChip phase={phase} />
      {/* Wood plaque with brass-edged outline, embossed cream text.
          Mirrors the visual heft of PhaseChip on the left so the strip
          reads as two balanced inlaid plaques. `.surface-walnut` is the
          procedural variant (right scale for a small pill; photographic
          would tile awkwardly). `.text-raised-wood` is the stronger
          embossed recipe — letters appear physically raised off the wood
          with a hard drop shadow + warm top highlight. The universal
          `.type-micro` halo also fires (parent is walnut, not brass)
          and anchors letters against the wood grain. */}
      <span className="surface-walnut inset-brass-edge type-micro text-raised-wood rounded-full px-3 py-1 text-[var(--ink)]">
        Hand {handIndex + 1} · vs {opponentName}
      </span>
    </header>
  );
}
