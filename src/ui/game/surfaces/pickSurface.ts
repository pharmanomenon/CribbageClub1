import type { Phase } from "@/engine/types";
import { DiscardSurface } from "./DiscardSurface";
import { CutSurface } from "./CutSurface";
import { PeggingSurface } from "./PeggingSurface";
import { ShowSurface } from "./ShowSurface";
import { CompleteSurface } from "./CompleteSurface";

export function pickSurface(phase: Phase): () => React.ReactNode {
  switch (phase) {
    case "discard": return DiscardSurface;
    case "cut": return CutSurface;
    case "pegging": return PeggingSurface;
    case "show_pone":
    case "show_dealer":
    case "show_crib":
      return ShowSurface;
    case "complete": return CompleteSurface;
  }
}
