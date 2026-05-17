"use client";

import { useEffect, useRef } from "react";
import { useGameStore } from "./useGameStore";
import { LocalTransport } from "./LocalTransport";
import type { GameTransport } from "./GameTransport";
import { HistoryCollector } from "./HistoryCollector";

interface Props {
  transport?: GameTransport;
  children: React.ReactNode;
}

/**
 * Hydrates the canonical store inside a lifecycle effect (CLAUDE.md INV-4).
 * The store starts at `state: null` on both server and client — hydration
 * mismatch is impossible by construction.
 *
 * `didInit` guards against React 19 strict-mode's double-effect by tracking
 * whether we've already kicked off init for the active transport.
 */
export function GameProvider({ transport, children }: Props): React.ReactNode {
  const init = useGameStore((s) => s.init);
  const didInit = useRef(false);

  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    const t = transport ?? new LocalTransport();
    init(t).catch((e) => {
      // Surface any unexpected failure visibly — silent loading screens are
      // worse than an explicit error.
      console.error("[GameProvider] init failed:", e);
    });
  }, [transport, init]);

  return (
    <>
      <HistoryCollector />
      {children}
    </>
  );
}
