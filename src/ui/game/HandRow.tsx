"use client";

import type { CardId } from "@/engine/types";
import { PlayingCard } from "@/ui/primitives/PlayingCard";

interface Props {
  cards: CardId[];
  selectedSet?: Set<CardId>;
  disabledSet?: Set<CardId>;
  hintedSet?: Set<CardId>;
  onToggle?: (id: CardId) => void;
  /**
   * When true, render each card with the `deal-in` keyframe styles so the
   * cards visibly arrive from the deck source. Controlled by the parent
   * surface (DiscardSurface drives this from `useDealMoment` so the deck
   * graphic, the prompt fade, and these animations share one source of
   * truth). Default false — surfaces that don't pass this prop get no
   * deal-in animation (correct for Pegging, Show, etc.).
   */
  dealing?: boolean;
}

/**
 * Slight fanned arc (-6°…+6°) with subtle outer-card vertical lift.
 * Absolute-positioned inside a fixed-height container so rotation doesn't
 * shove neighbours (POLISH §11).
 *
 * Returns null when empty; the 96-px Hand slot in SurfaceLayout stays
 * reserved by the grid (CLAUDE.md INV-13).
 *
 * Deal-in stagger (when `dealing=true`): each card runs the `deal-in`
 * keyframe with a per-card delay of `i * 140ms`. Per-card
 * `--deal-source-x` makes each card start at the horizontal centre of the
 * row (where the DealDeck graphic sits) and arc out to its slot. The
 * animation lives on an outer wrapper; the fan-and-lift transform lives
 * on an inner element so the two never fight for the `transform`
 * property.
 *
 * Why a prop and not self-detection? Self-detecting via `usePrevious`
 * breaks: when the parent's `dealMomentActive` flips true (after the
 * useDealMoment effect), HandRow re-renders, `prev` is no longer
 * undefined, the animation inline styles are removed mid-flight, and the
 * cards visibly snap to their final positions. Driving from a prop keeps
 * the styles present for the full deal window.
 */
export function HandRow({
  cards,
  selectedSet,
  disabledSet,
  hintedSet,
  onToggle,
  dealing = false,
}: Props): React.ReactNode {
  if (cards.length === 0) return null;
  const cardW = 56;
  const overlap = 18; // gap between centres = cardW - overlap = 38 px
  const totalW = (cards.length - 1) * (cardW - overlap) + cardW;
  return (
    <div
      className="relative flex items-end justify-center pb-1"
      style={{ width: totalW, height: 96 }}
    >
      {cards.map((id, i) => {
        const selected = selectedSet?.has(id) ?? false;
        const disabled = disabledSet?.has(id) ?? false;
        const hinted = hintedSet?.has(id) ?? false;
        const centre = (cards.length - 1) / 2;
        const offset = i - centre;
        const angle = (offset / Math.max(centre, 1)) * 6; // -6°..+6°
        const lift = Math.abs(offset) * 1.4; // outer cards lift slightly
        // Source X is each card's offset back to the row's horizontal centre
        // (negated so the value points FROM the slot TO the centre). The
        // keyframe begins at translate(sourceX, -140px) so every card starts
        // visually stacked at the row centre.
        const sourceX = (centre - i) * (cardW - overlap);
        const dealStyle = dealing
          ? {
              animationName: "deal-in",
              animationDuration: "640ms",
              animationTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
              animationDelay: `${i * 260}ms`,
              animationFillMode: "backwards" as const,
              ["--deal-source-x" as string]: `${sourceX}px`,
            }
          : undefined;
        return (
          <div
            key={id}
            className="absolute bottom-0"
            data-deal-in={dealing ? "true" : undefined}
            style={{
              left: i * (cardW - overlap),
              zIndex: selected ? 50 : 10 + i,
              ...dealStyle,
            }}
          >
            <div
              className="origin-bottom"
              style={{
                transform: selected
                  ? `translateY(-12px) rotate(0deg)`
                  : `translateY(-${lift}px) rotate(${angle}deg)`,
                transition: "transform 220ms cubic-bezier(0.4, 0.0, 0.2, 1)",
              }}
            >
              <PlayingCard
                cardId={id}
                state={
                  disabled
                    ? "disabled"
                    : selected
                      ? "selected"
                      : "default"
                }
                idleHint={hinted && !disabled && !selected}
                onClick={
                  onToggle && !disabled ? () => onToggle(id) : undefined
                }
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
