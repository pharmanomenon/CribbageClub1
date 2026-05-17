"use client";

import { useEffect, useRef } from "react";
import { useGameStore } from "@/state/useGameStore";
import { useHistoryStore } from "@/state/useHistoryStore";
import { narrate, type NarrationLine } from "@/lib/narrate";
import type { GameEvent } from "@/engine/types";

/**
 * Bridges the canonical game store's transient `lastEvents` buffer into the
 * persisted UX history store. Mounted once from `GameProvider`. Owns no
 * timers. Same lifecycle shape as `PreferencesHydrator`.
 *
 * Hydrates the history store on first mount, then watches `lastEvents` by
 * reference and pushes a narrated line per event whenever the reference
 * changes. The first ingest after init is the empty `[]` set by init(),
 * which produces no narration.
 */
export function HistoryCollector(): React.ReactNode {
  const hydrate = useHistoryStore((s) => s.hydrate);
  const hydrated = useHistoryStore((s) => s.hydrated);
  const append = useHistoryStore((s) => s.append);
  const lastEvents = useGameStore((s) => s.lastEvents);
  const state = useGameStore((s) => s.state);
  const viewerSeat = useGameStore((s) => s.viewerSeat);
  const opponentName = useGameStore((s) => s.opponentName);

  const dispatchSeqRef = useRef(0);
  const prevEventsRef = useRef<GameEvent[] | null>(null);

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);

  useEffect(() => {
    if (prevEventsRef.current === lastEvents) return;
    prevEventsRef.current = lastEvents;
    if (lastEvents.length === 0) return;
    if (!state || !viewerSeat) return;
    dispatchSeqRef.current += 1;
    const tag = `h${state.handIndex}-d${dispatchSeqRef.current}`;
    const ctx = {
      viewerSeat,
      opponentName,
      handIndex: state.handIndex,
      dealer: state.dealer,
    };
    const lines: NarrationLine[] = lastEvents.map((e) => narrate(e, ctx));
    append(lines, state.scores, tag);
  }, [lastEvents, state, viewerSeat, opponentName, append]);

  return null;
}
