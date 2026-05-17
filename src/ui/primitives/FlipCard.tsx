"use client";

import type { CardId } from "@/engine/types";
import { PlayingCard } from "@/ui/primitives/PlayingCard";
import { CardBack } from "@/ui/primitives/CardBack";

interface Props {
  cardId: CardId;
  size?: "sm" | "md";
  /** When true, the card is shown face-up. When false, face-down (CardBack). */
  revealed: boolean;
}

/**
 * A card that flips face-down → face-up via CSS 3D rotation when `revealed`
 * transitions to true. Used for the starter card's "cut reveal" entrance.
 *
 * Pure CSS — INV-8 compliant. No motion library.
 */
export function FlipCard({ cardId, size = "md", revealed }: Props): React.ReactNode {
  const dims = size === "md" ? { w: 58, h: 84 } : { w: 44, h: 62 };
  return (
    <div
      className="relative inline-block"
      style={{
        width: dims.w,
        height: dims.h,
        perspective: 600,
      }}
    >
      <div
        className={revealed ? "animate-cut-flip" : undefined}
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          transformStyle: "preserve-3d",
          transform: revealed ? "rotateY(0deg)" : "rotateY(180deg)",
        }}
      >
        {/* Face — front (shown when rotation reaches 0deg). */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
        >
          <PlayingCard cardId={cardId} size={size} />
        </div>
        {/* Back — visible when rotation is at 180deg. */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
        >
          <CardBack size={size} />
        </div>
      </div>
    </div>
  );
}
