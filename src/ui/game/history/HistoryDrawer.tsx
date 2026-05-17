"use client";

import { useEffect, useRef, useState } from "react";
import {
  useHistoryStore,
  groupByHand,
  type HistoryEntry,
} from "@/state/useHistoryStore";
import { HistoryRow } from "./HistoryRow";
import { schedule } from "@/lib/scheduler";

/**
 * Bottom drawer for the Recent Plays narration log. Lives inside the
 * GameStage walnut plate (NOT inside the felt — INV-11). Collapsed shows
 * only a small brass handle at the bottom-center; tapping expands the
 * drawer upward to overlay the bottom portion of the felt without
 * displacing it.
 *
 * Right-aligned per INV-11 isn't violated because the Action button stays
 * in the felt's Action zone and the centered handle does not reach the
 * right-bottom corner.
 *
 * Animations:
 *   - Drawer height transitions smoothly via CSS.
 *   - New entries arriving while open get `.animate-history-row`.
 */
export function HistoryDrawer(): React.ReactNode {
  const entries = useHistoryStore((s) => s.entries);
  const unreadCount = useHistoryStore((s) => s.unreadCount);
  const markRead = useHistoryStore((s) => s.markRead);

  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const prevLengthRef = useRef(entries.length);
  const newIdsRef = useRef<Set<string>>(new Set());

  // While open, refresh relative timestamps every 15s.
  useEffect(() => {
    if (!open) return;
    let cancel: { cancel: () => void } | null = null;
    const tick = () => {
      setNow(Date.now());
      cancel = schedule(tick, 15_000);
    };
    cancel = schedule(tick, 15_000);
    return () => {
      if (cancel) cancel.cancel();
    };
  }, [open]);

  // Track which entry ids are "new" so HistoryRow can animate them in.
  useEffect(() => {
    if (entries.length > prevLengthRef.current) {
      const fresh = entries.slice(prevLengthRef.current).map((e) => e.id);
      newIdsRef.current = new Set([...newIdsRef.current, ...fresh]);
    }
    prevLengthRef.current = entries.length;
  }, [entries]);

  const toggle = () => {
    if (!open) {
      markRead();
      newIdsRef.current = new Set();
      setNow(Date.now());
    }
    setOpen((o) => !o);
  };

  const grouped = groupByHand(entries);
  const isEmpty = entries.length === 0;

  return (
    <>
      {/* Tap-catcher: when open, taps outside the drawer collapse it. Sits
          above the felt content but below the drawer itself. */}
      {open ? (
        <button
          type="button"
          aria-label="Close recent plays"
          onClick={() => setOpen(false)}
          className="absolute inset-0 z-20 cursor-default bg-transparent"
        />
      ) : null}

      <div
        className="absolute left-3 right-3 z-30 flex flex-col overflow-hidden rounded-2xl transition-[height] duration-300 ease-out"
        style={{
          bottom: 12,
          height: open ? "min(60dvh, 460px)" : 32,
          maxWidth: open ? undefined : 168,
          marginLeft: open ? undefined : "auto",
          marginRight: open ? undefined : "auto",
        }}
      >
        {/* Handle / title bar — always at the top of the drawer body. */}
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="history-panel"
          className="surface-brass-dark inset-brass-edge type-micro-sm relative flex h-8 items-center justify-center gap-2 px-3 text-[#1a0f08] transition-transform active:scale-[0.98]"
          style={{ borderRadius: open ? "12px 12px 0 0" : 999 }}
        >
          <span aria-hidden className="text-[10px] opacity-70">
            {open ? "▾" : "▴"}
          </span>
          <span className="font-semibold tracking-[0.08em]">
            {open ? "RECENT PLAYS" : "RECENT"}
          </span>
          {!open && unreadCount > 0 ? (
            <span
              aria-label={`${unreadCount} unread`}
              className="ml-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none"
              style={{
                background: "var(--brass-hi)",
                color: "#1a0f08",
                boxShadow: "0 0 4px rgba(245,217,138,0.7)",
              }}
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : null}
        </button>

        {/* Body — only rendered while open so the entries don't paint
            beneath the closed handle. */}
        {open ? (
          <div
            id="history-panel"
            role="region"
            aria-label="Recent plays"
            className="surface-walnut inset-brass-edge flex min-h-0 flex-1 flex-col"
            style={{ borderRadius: "0 0 12px 12px" }}
          >
            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
              {isEmpty ? (
                <p
                  className="px-1 py-6 text-center italic text-[var(--ink-faint)]"
                  style={{ fontFamily: "var(--font-italic)", fontSize: 13 }}
                >
                  No plays yet. Cut for the starter to begin.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {grouped.map(({ handIndex, entries: hand }) => (
                    <HandGroup
                      key={handIndex}
                      handIndex={handIndex}
                      entries={hand}
                      now={now}
                      newIds={newIdsRef.current}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}

function HandGroup({
  handIndex,
  entries,
  now,
  newIds,
}: {
  handIndex: number;
  entries: HistoryEntry[];
  now: number;
  newIds: Set<string>;
}): React.ReactNode {
  return (
    <section className="flex flex-col gap-1.5">
      <h3
        className="type-micro px-1 text-[rgba(245,217,138,0.78)]"
      >
        HAND {handIndex + 1}
      </h3>
      {/* Newest first within a hand. */}
      {[...entries].reverse().map((e) => (
        <HistoryRow key={e.id} entry={e} now={now} isNew={newIds.has(e.id)} />
      ))}
    </section>
  );
}
