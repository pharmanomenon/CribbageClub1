import type { Phase } from "@/engine/types";

interface Props {
  phase: Phase;
}

const LABELS: Record<Phase, string> = {
  discard: "Discard",
  cut: "Cut",
  pegging: "Pegging",
  show_pone: "Show — pone",
  show_dealer: "Show — dealer",
  show_crib: "Show — crib",
  complete: "Complete",
};

export function PhaseChip({ phase }: Props): React.ReactNode {
  return (
    <div className="surface-brass brass-lit-edge elevation-low inline-flex items-center gap-1.5 rounded-full px-2.5 py-1">
      <span
        className="size-1.5 rounded-full"
        style={{
          background:
            "radial-gradient(circle at 30% 30%, #ffd28a, var(--brass-deep))",
          boxShadow: "0 0 4px rgba(245,217,138,0.6)",
        }}
      />
      <span className="type-micro-sm text-engraved text-[#1a0f08]">
        {LABELS[phase]}
      </span>
    </div>
  );
}
