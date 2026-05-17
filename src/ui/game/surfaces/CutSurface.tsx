"use client";

import { useGameStore } from "@/state/useGameStore";
import { SurfaceLayout } from "@/ui/primitives/SurfaceLayout";
import { ActionButton } from "@/ui/primitives/ActionButton";
import { CardBack } from "@/ui/primitives/CardBack";
import { otherSeat } from "@/engine/types";

export function CutSurface(): React.ReactNode {
  const view = useGameStore((s) => s.view)!;
  const dispatch = useGameStore((s) => s.dispatch);
  const opponentName = useGameStore((s) => s.opponentName);
  const cutSeat = otherSeat(view.dealer);
  const isViewerCutter = cutSeat === view.viewerSeat;

  return (
    <SurfaceLayout
      stage={
        <div className="flex flex-col items-center gap-4">
          <p className="type-prompt text-engraved-light max-w-[280px] text-center text-[var(--ink)]">
            {isViewerCutter
              ? "Tap the deck to cut for the starter."
              : `${opponentName} is cutting the deck…`}
          </p>
          <div
            className="relative cursor-pointer"
            data-idle-hint={isViewerCutter ? "true" : undefined}
            onClick={
              isViewerCutter
                ? () => void dispatch({ type: "cut", seat: cutSeat })
                : undefined
            }
            role={isViewerCutter ? "button" : undefined}
            aria-label={isViewerCutter ? "Cut the deck" : undefined}
          >
            <div className="absolute" style={{ left: 6, top: 6 }}>
              <CardBack rotate={-4} />
            </div>
            <div className="absolute" style={{ left: 3, top: 3 }}>
              <CardBack rotate={2} />
            </div>
            <div className="relative">
              <CardBack rotate={-1} />
            </div>
          </div>
        </div>
      }
      hand={null}
      action={
        <ActionButton
          label={isViewerCutter ? "Cut the deck" : `${opponentName} is cutting`}
          enabled={isViewerCutter}
          onClick={() => void dispatch({ type: "cut", seat: cutSeat })}
          idleHint={isViewerCutter}
        />
      }
    />
  );
}
