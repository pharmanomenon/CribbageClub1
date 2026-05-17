"use client";

import { useEffect, useState } from "react";
import type { CardId, ScoringResult } from "@/engine/types";
import { otherSeat } from "@/engine/types";
import { useGameStore } from "@/state/useGameStore";
import { SurfaceLayout } from "@/ui/primitives/SurfaceLayout";
import { ActionButton } from "@/ui/primitives/ActionButton";
import { PlayingCard } from "@/ui/primitives/PlayingCard";
import { CardBack } from "@/ui/primitives/CardBack";
import {
  ShowReviewOverlay,
  type ShowOverlayMode,
} from "@/ui/game/overlays/ShowReviewOverlay";

type Which = "pone" | "dealer" | "crib";
type ResultMap = Record<Which, ScoringResult | null>;
const EMPTY_RESULTS: ResultMap = { pone: null, dealer: null, crib: null };
const ORDER: Which[] = ["pone", "dealer", "crib"];

export function ShowSurface(): React.ReactNode {
  const view = useGameStore((s) => s.view)!;
  const events = useGameStore((s) => s.lastEvents);
  const dispatch = useGameStore((s) => s.dispatch);
  const opponentName = useGameStore((s) => s.opponentName);

  // Queue show results so we never lose a breakdown when the engine races
  // through phases (Brass auto-counts dealer then crib in ~650 ms).
  const [shownResults, setShownResults] = useState<ResultMap>(EMPTY_RESULTS);
  const [ack, setAck] = useState<Record<Which, boolean>>({
    pone: false, dealer: false, crib: false,
  });

  useEffect(() => {
    setShownResults(EMPTY_RESULTS);
    setAck({ pone: false, dealer: false, crib: false });
  }, [view.handIndex]);

  useEffect(() => {
    for (const e of events) {
      if (e.type === "show") {
        const which = e.which;
        const result = e.result;
        setShownResults((prev) => (prev[which] ? prev : { ...prev, [which]: result }));
      }
    }
  }, [events]);

  // Oldest unacked breakdown — takes priority over the current phase CTA.
  const pendingWhich: Which | null =
    ORDER.find((w) => shownResults[w] !== null && !ack[w]) ?? null;

  // The current phase's "which" + actor + counted status.
  const phaseWhich: Which =
    view.phase === "show_pone" ? "pone"
    : view.phase === "show_dealer" ? "dealer"
    : "crib";
  const phaseActor = phaseWhich === "pone" ? otherSeat(view.dealer) : view.dealer;
  const isPhaseActorViewer = phaseActor === view.viewerSeat;
  const phaseCounted = view.scoredShow[phaseWhich];

  // Decide what the overlay shows right now. Priority:
  //   1. Pending unacked breakdown → breakdown view for that `which`
  //   2. Current phase needs viewer to count → CTA
  //   3. Current phase waiting for opponent → waiting view
  const overlayWhich: Which = pendingWhich ?? phaseWhich;
  const overlayMode: ShowOverlayMode = (() => {
    if (pendingWhich) {
      return {
        kind: "breakdown",
        result: shownResults[pendingWhich]!,
        onNext: () => onAck(pendingWhich),
      };
    }
    if (!phaseCounted) {
      if (isPhaseActorViewer) {
        return {
          kind: "count_cta",
          ctaLabel: phaseWhich === "crib" ? "Count crib" : "Count hand",
          prompt: phaseWhich === "crib"
            ? "Ready to count your crib"
            : "Ready to count your hand",
          onCount: () => void dispatch({ type: "count", seat: phaseActor }),
        };
      }
      return {
        kind: "waiting",
        prompt: phaseWhich === "crib"
          ? `${opponentName} is counting their crib…`
          : `${opponentName} is counting their hand…`,
      };
    }
    // phaseCounted is true but no pending entry — engine has advanced past
    // this phase and the user already acked. Show a soft waiting state for
    // the briefest moment until the next phase's event arrives.
    return {
      kind: "waiting",
      prompt: `${opponentName} is counting…`,
    };
  })();

  // Cards inside the overlay (and behind, on the stage). Derived from the
  // `which` the overlay is currently showing.
  const overlayCards = cardsForWhich(overlayWhich, view);
  const overlayTitle = describeTitle(
    overlayWhich,
    isWhichActorViewer(overlayWhich, view.dealer, view.viewerSeat),
    opponentName,
  );

  function onAck(which: Which): void {
    setAck((a) => ({ ...a, [which]: true }));
    if (which === "crib" && view.phase === "show_crib" && view.scoredShow.crib) {
      void dispatch({ type: "deal_next" }).catch(() => {});
    }
  }

  // The stage behind the overlay still shows the cards for the current
  // phase. It's blurred by the modal so this is just compositional context
  // — not a primary read.
  const stageCards = cardsForWhich(phaseWhich, view);
  const stagePrompt = describeStagePrompt(phaseWhich, isPhaseActorViewer, opponentName);

  // Action button on the play screen — the popup is the primary control,
  // so the button just mirrors state (subtly).
  const action: React.ReactNode = (() => {
    if (view.phase === "show_crib" && view.scoredShow.crib && !pendingWhich) {
      return (
        <ActionButton
          label="Next hand"
          enabled
          onClick={() => void dispatch({ type: "deal_next" }).catch(() => {})}
        />
      );
    }
    return <ActionButton label="Reviewing…" enabled={false} />;
  })();

  return (
    <SurfaceLayout
      stage={
        <>
          <div className="flex w-full max-w-[400px] flex-col items-center gap-3">
            <p className="type-prompt text-engraved-light text-center text-[var(--ink)]">
              {stagePrompt}
            </p>
            <div className="flex items-end gap-1.5">
              {stageCards && stageCards.length > 0
                ? stageCards.map((id) => <PlayingCard key={id} cardId={id} size="sm" />)
                : Array.from({ length: 4 }).map((_, i) => (
                    <CardBack key={i} size="sm" />
                  ))}
              {view.starter !== null && (
                <div className="ml-2" style={{ transform: "rotate(-6deg)" }}>
                  <PlayingCard cardId={view.starter} size="sm" />
                </div>
              )}
            </div>
          </div>
          <ShowReviewOverlay
            title={overlayTitle}
            cards={overlayCards}
            starter={view.starter}
            mode={overlayMode}
          />
        </>
      }
      hand={null}
      action={action}
    />
  );
}

function describeTitle(
  which: Which,
  isActorViewer: boolean,
  opponentName: string,
): string {
  if (which === "crib") {
    return isActorViewer ? "Your crib" : `${opponentName}'s crib`;
  }
  return isActorViewer ? "Your hand" : `${opponentName}'s hand`;
}

function describeStagePrompt(
  which: Which,
  isActorViewer: boolean,
  opponentName: string,
): string {
  if (which === "crib") {
    return isActorViewer ? "Count your crib" : `${opponentName} counts their crib`;
  }
  return isActorViewer ? "Count your hand" : `${opponentName} counts their hand`;
}

function isWhichActorViewer(
  which: Which,
  dealer: "player_one" | "player_two",
  viewer: "player_one" | "player_two",
): boolean {
  const actor = which === "pone" ? otherSeat(dealer) : dealer;
  return actor === viewer;
}

function cardsForWhich(
  which: Which,
  view: {
    dealer: "player_one" | "player_two";
    viewerSeat: "player_one" | "player_two";
    viewerKeep: CardId[];
    opponentKeep: CardId[] | null;
    crib: CardId[] | null;
  },
): CardId[] {
  if (which === "crib") return view.crib ?? [];
  const actor = which === "pone" ? otherSeat(view.dealer) : view.dealer;
  if (actor === view.viewerSeat) return view.viewerKeep;
  return view.opponentKeep ?? [];
}
