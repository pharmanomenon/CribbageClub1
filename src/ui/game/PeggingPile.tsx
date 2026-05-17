import type { PeggingPlay, Seat } from "@/engine/types";
import { PlayingCard } from "@/ui/primitives/PlayingCard";

interface Props {
  pile: PeggingPlay[];
  viewerSeat: Seat;
}

/**
 * The played cards in the current sub-pile, overlapping slightly. The viewer's
 * cards subtly lift; opponent's cards subtly recede.
 *
 * Each card wrapper carries `.animate-card-enter`; because React keys are
 * stable per `${card}-${i}`, only newly-mounted cards run the keyframe. When
 * a sub-pile resets, all cards unmount and the next play enters fresh — which
 * reads naturally as "new sub-pile begins". The deal-in keyframe lives on an
 * outer wrapper so it does not fight the inner seat-lift transform.
 */
export function PeggingPile({ pile, viewerSeat }: Props): React.ReactNode {
  if (pile.length === 0) {
    return (
      <div className="type-micro flex h-20 items-center justify-center text-[rgba(245,217,138,0.78)]">
        No cards yet
      </div>
    );
  }
  const cardW = 42;
  const overlap = 24;
  const totalW = (pile.length - 1) * (cardW - overlap) + cardW;
  return (
    <div className="relative" style={{ width: totalW, height: 72 }}>
      {pile.map((play, i) => (
        <div
          key={`${play.card}-${i}`}
          className="absolute bottom-0 animate-card-enter"
          style={{
            left: i * (cardW - overlap),
            zIndex: i + 1,
          }}
        >
          <div
            style={{
              transform:
                play.seat === viewerSeat ? "translateY(-2px)" : "translateY(4px)",
            }}
          >
            <PlayingCard cardId={play.card} size="sm" />
          </div>
        </div>
      ))}
    </div>
  );
}
