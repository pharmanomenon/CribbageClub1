"use client";

import { useEffect, useRef, useState } from "react";
import { useGameStore } from "@/state/useGameStore";
import { SurfaceLayout } from "@/ui/primitives/SurfaceLayout";
import { ActionButton } from "@/ui/primitives/ActionButton";
import { PlayingCard } from "@/ui/primitives/PlayingCard";
import { FlipCard } from "@/ui/primitives/FlipCard";
import { HandRow } from "@/ui/game/HandRow";
import { PeggingPile } from "@/ui/game/PeggingPile";
import { PeggingScoreFlash } from "@/ui/game/overlays/PeggingScoreFlash";
import { selectFlashContent, selectLastPlayEvent } from "@/state/selectors";
import { schedule } from "@/lib/scheduler";
import { usePreferences } from "@/state/usePreferences";

/**
 * On first mount, decide whether the starter card should perform its "cut
 * reveal" entrance: yes when the most-recent `lastEvents` from the dispatch
 * that pushed us into pegging contains a `cut` event. The reveal is a brief
 * face-down hold (240 ms) followed by a 360 ms 3D flip via `.animate-cut-flip`
 * in FlipCard.
 *
 * This is the only place the cut reveal can live: doCut auto-advances to
 * pegging in the same reduce(), so CutSurface unmounts immediately.
 */
function useStarterReveal(hasCutEvent: boolean): boolean {
  const pacing = usePreferences((s) => s.pacing);
  const initialRevealed = !hasCutEvent || pacing === "instant";
  const [revealed, setRevealed] = useState(initialRevealed);
  const cancelRef = useRef<{ cancel: () => void } | null>(null);

  useEffect(() => {
    if (initialRevealed) return;
    cancelRef.current = schedule(() => {
      setRevealed(true);
      cancelRef.current = null;
    }, 440);
    return () => {
      if (cancelRef.current) {
        cancelRef.current.cancel();
        cancelRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return revealed;
}

export function PeggingSurface(): React.ReactNode {
  const view = useGameStore((s) => s.view)!;
  const events = useGameStore((s) => s.lastEvents);
  const dispatch = useGameStore((s) => s.dispatch);
  const opponentName = useGameStore((s) => s.opponentName);

  // Capture cut-event-on-mount once. Re-renders that flush `lastEvents` later
  // (e.g. a play event arriving) must not retrigger the reveal.
  const cutOnMountRef = useRef<boolean | null>(null);
  if (cutOnMountRef.current === null) {
    cutOnMountRef.current = events.some((e) => e.type === "cut");
  }
  const revealed = useStarterReveal(cutOnMountRef.current);

  const lastPlay = selectLastPlayEvent(events);
  const flash = selectFlashContent(events);
  const flashCaption = flash?.caption ?? null;
  const flashScore = flash?.score ?? null;
  const flashAttrs = flash?.attrs ?? null;
  const isFlashViewerScore = flash?.seat === view.viewerSeat;

  const playCard = (card: number) => {
    if (!view.isViewerTurn) return;
    void dispatch({ type: "play", seat: view.viewerSeat, card });
  };

  const sayGo = () => {
    void dispatch({ type: "say_go", seat: view.viewerSeat });
  };

  const action =
    view.isViewerTurn && !view.viewerCanPlay
      ? <ActionButton label="Say go" enabled onClick={sayGo} idleHint />
      : view.isViewerTurn
        ? <ActionButton label="Tap a card" enabled={false} />
        : <ActionButton label={`${opponentName} is thinking`} enabled={false} />;

  return (
    <SurfaceLayout
      stage={
        // Flash is a SIBLING of the content wrapper so its `absolute inset-0`
        // scopes to the SurfaceLayout's Stage zone (CLAUDE.md INV-12), not to
        // a nested column.
        <>
          <div className="flex w-full max-w-[400px] flex-col items-center gap-3 px-3">
            {/* Starter mini-card + pile total brass oval */}
            <div className="flex items-center gap-3">
              {view.starter !== null && (
                <div style={{ transform: "rotate(-6deg)" }}>
                  {cutOnMountRef.current ? (
                    <FlipCard cardId={view.starter} size="sm" revealed={revealed} />
                  ) : (
                    <PlayingCard cardId={view.starter} size="sm" />
                  )}
                </div>
              )}
              <div className="surface-brass brass-lit-edge elevation-low flex items-center gap-2 rounded-full px-4 py-1.5">
                <span className="type-micro-sm text-[#5a4218]">Pile total</span>
                <span
                  className="text-engraved tabular-nums text-[#1a0f08]"
                  style={{
                    fontFamily: "var(--font-display)",
                    fontWeight: 700,
                    fontSize: 24,
                    lineHeight: 1,
                    letterSpacing: "-0.01em",
                  }}
                >
                  {view.pegging.runningTotal}
                </span>
              </div>
            </div>

            <PeggingPile pile={view.pegging.pile} viewerSeat={view.viewerSeat} />

            {/* Last play plaque */}
            {lastPlay ? (
              <div className="surface-walnut inset-brass-edge type-micro-sm flex items-center gap-1 rounded-full px-3 py-1 text-[var(--ink-dim)]">
                Last:&nbsp;
                <span className="text-[var(--ink)]">
                  {lastPlay.seat === view.viewerSeat ? "You" : opponentName}
                </span>
              </div>
            ) : null}
          </div>

          {/* Overlay — scoped to the Stage zone (INV-12). */}
          <PeggingScoreFlash
            caption={flashCaption}
            score={flashScore}
            isViewerScore={!!isFlashViewerScore}
            attrs={flashAttrs}
          />
        </>
      }
      hand={
        <HandRow
          cards={view.viewerHand}
          disabledSet={
            view.isViewerTurn
              ? new Set(
                  view.viewerHand.filter((id) => !view.legalViewerPlays.includes(id)),
                )
              : new Set(view.viewerHand)
          }
          hintedSet={
            view.isViewerTurn && view.viewerCanPlay
              ? new Set(view.legalViewerPlays)
              : undefined
          }
          onToggle={view.isViewerTurn ? playCard : undefined}
        />
      }
      action={action}
    />
  );
}
