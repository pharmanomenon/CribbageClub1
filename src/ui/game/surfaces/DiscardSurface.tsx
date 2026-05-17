"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import type { CardId } from "@/engine/types";
import { useGameStore } from "@/state/useGameStore";
import { SurfaceLayout } from "@/ui/primitives/SurfaceLayout";
import { ActionButton } from "@/ui/primitives/ActionButton";
import { HandRow } from "@/ui/game/HandRow";
import { DealDeck } from "@/ui/game/DealDeck";
import { useDealMoment } from "@/ui/hooks/useDealMoment";

export function DiscardSurface(): React.ReactNode {
  const view = useGameStore((s) => s.view)!;
  const dispatch = useGameStore((s) => s.dispatch);
  const opponentName = useGameStore((s) => s.opponentName);
  const [selected, setSelected] = useState<CardId[]>([]);

  // Reset selection when the viewer's hand changes (after dispatch or new hand).
  useEffect(() => {
    setSelected((sel) => sel.filter((id) => view.viewerHand.includes(id)));
  }, [view.viewerHand]);

  const toggle = (id: CardId) => {
    setSelected((sel) =>
      sel.includes(id)
        ? sel.filter((c) => c !== id)
        : sel.length < 2
          ? [...sel, id]
          : sel,
    );
  };

  const ownDealer = view.dealer === view.viewerSeat;
  const dealerLabel = ownDealer ? "Your crib" : `${opponentName}'s crib`;
  const promptKey =
    selected.length === 0 ? "tap_two" : selected.length === 1 ? "pick_one_more" : "ready";

  const onDiscard = async () => {
    if (selected.length !== 2) return;
    await dispatch({
      type: "discard",
      seat: view.viewerSeat,
      cards: [selected[0]!, selected[1]!],
    });
    setSelected([]);
  };

  // Show waiting state if viewer already discarded.
  const viewerDiscarded = view.viewerKeep.length > 0;

  const dealMomentActive = useDealMoment(view.handIndex);

  return (
    <SurfaceLayout
      stage={
        // DealDeck is a SIBLING of the content wrapper so its `absolute`
        // positioning scopes to the Stage zone's `relative` parent — same
        // pattern as PeggingScoreFlash (INV-12).
        <>
          <AnimatePresence>
            {dealMomentActive ? <DealDeck key="deal-deck" /> : null}
          </AnimatePresence>
          {/* Prompt fades out during the deal moment so the deck doesn't
              collide with "Choose 2 cards...". Opacity-only — no layout
              shift; the prompt fades back in once dealing completes. */}
          <div
            className="flex flex-col items-center gap-3 px-4 text-center"
            style={{
              opacity: dealMomentActive ? 0 : 1,
              pointerEvents: dealMomentActive ? "none" : "auto",
              transition: "opacity 240ms ease-out",
            }}
          >
          <p className="type-prompt text-engraved-light text-[var(--ink)]">
            {viewerDiscarded ? (
              <>Waiting for {opponentName}…</>
            ) : (
              <>
                Choose 2 cards for{" "}
                <span
                  className="font-semibold not-italic"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {ownDealer ? "your" : `${opponentName}'s`} crib
                </span>
              </>
            )}
          </p>
          <span className="type-micro text-[rgba(245,217,138,0.78)]">
            {dealerLabel}
          </span>
            {!viewerDiscarded && (
              <div className="surface-walnut inset-brass-edge type-micro-sm mt-1 rounded-full px-3 py-1 text-[var(--ink-dim)]">
                {promptKey === "tap_two"
                  ? "Tap two cards"
                  : promptKey === "pick_one_more"
                    ? "Pick one more"
                    : "Ready to discard"}
              </div>
            )}
          </div>
        </>
      }
      hand={
        viewerDiscarded ? null : (
          <HandRow
            cards={view.viewerHand}
            selectedSet={new Set(selected)}
            onToggle={toggle}
            hintedSet={selected.length < 2 ? new Set(view.viewerHand) : undefined}
            dealing={dealMomentActive}
          />
        )
      }
      action={
        <ActionButton
          label="Discard"
          enabled={!viewerDiscarded && selected.length === 2}
          onClick={onDiscard}
          idleHint={selected.length === 2}
        />
      }
    />
  );
}

