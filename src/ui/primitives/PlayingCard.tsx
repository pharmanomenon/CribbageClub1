import type { CardId } from "@/engine/types";
import { cardFromId } from "@/engine/deck";

export type CardState = "default" | "selected" | "disabled" | "hinted";

interface Props {
  cardId: CardId;
  state?: CardState;
  size?: "sm" | "md";
  onClick?: () => void;
  idleHint?: boolean;
}

/**
 * Ivory paper-grain card face (POLISH §7).
 *   - Default: tabletop drop shadow + brass inner ring + warm lit-corner spot.
 *   - Selected: -translate-y-4, brass ring, ember-glow halo.
 *   - Disabled: dim + saturate down.
 *   - Hinted: idle-hint breathing.
 *
 * Hover lift (-translate-y-1) is applied when onClick is provided.
 */
export function PlayingCard({
  cardId,
  state = "default",
  size = "md",
  onClick,
  idleHint = false,
}: Props): React.ReactNode {
  const card = cardFromId(cardId);
  const isRed = card.suit === "D" || card.suit === "H";
  const dims =
    size === "md"
      ? { w: 58, h: 84, rank: 16, suit: 22, pad: 4 }
      : { w: 44, h: 62, rank: 13, suit: 16, pad: 3 };

  const liftClass =
    state === "selected"
      ? "-translate-y-4"
      : onClick
        ? "hover:-translate-y-1 active:translate-y-0"
        : "";
  const ringClass =
    state === "selected"
      ? "ring-2 ring-[var(--brass-hi)] glow-warm"
      : "";
  const dimClass = state === "disabled" ? "opacity-40 saturate-50" : "";

  const Wrapper = onClick && state !== "disabled" ? "button" : "div";
  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={state === "disabled" ? undefined : onClick}
      data-idle-hint={idleHint ? "true" : undefined}
      className={`card-paper relative inline-block rounded-[7px] transition-all duration-200 will-change-transform ${liftClass} ${ringClass} ${dimClass}`}
      style={{ width: dims.w, height: dims.h }}
    >
      {/* Corner rank — top-left */}
      <span
        className="absolute leading-none"
        style={{
          left: dims.pad,
          top: dims.pad,
          fontSize: dims.rank,
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          color: isRed ? "#a8233b" : "#15110d",
          textShadow: "0 1px 0 rgba(255,255,255,0.55)",
          letterSpacing: "-0.02em",
        }}
      >
        {card.rank === "T" ? "10" : card.rank}
      </span>
      {/* Center suit glyph */}
      <span
        className="absolute left-1/2 top-1/2 leading-none"
        style={{
          fontSize: dims.suit,
          transform: "translate(-50%, -50%)",
          color: isRed ? "#a8233b" : "#15110d",
          textShadow: "0 1px 0 rgba(255,255,255,0.4)",
        }}
      >
        {suitGlyph(card.suit)}
      </span>
      {/* Corner rank — bottom-right, rotated */}
      <span
        className="absolute leading-none"
        style={{
          right: dims.pad,
          bottom: dims.pad,
          fontSize: dims.rank,
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          color: isRed ? "#a8233b" : "#15110d",
          textShadow: "0 1px 0 rgba(255,255,255,0.55)",
          letterSpacing: "-0.02em",
          transform: "rotate(180deg)",
        }}
      >
        {card.rank === "T" ? "10" : card.rank}
      </span>
    </Wrapper>
  );
}

function suitGlyph(suit: "C" | "D" | "H" | "S"): string {
  switch (suit) {
    case "C": return "♣";
    case "D": return "♦";
    case "H": return "♥";
    case "S": return "♠";
  }
}
