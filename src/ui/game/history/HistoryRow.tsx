"use client";

import type { HistoryEntry } from "@/state/useHistoryStore";

function relativeTime(ts: number, now: number): string {
  const delta = Math.max(0, now - ts);
  if (delta < 10_000) return "just now";
  if (delta < 60_000) return `${Math.round(delta / 1000)}s ago`;
  if (delta < 3_600_000) return `${Math.round(delta / 60_000)}m ago`;
  return `${Math.round(delta / 3_600_000)}h ago`;
}

interface Props {
  entry: HistoryEntry;
  now: number;
  isNew?: boolean;
}

/**
 * One narration line. Brass dot · text · optional `+N` brass pill · relative
 * time. The `isNew` flag triggers the `history-slide-in` keyframe on mount
 * for entries that arrive while the drawer is open.
 */
export function HistoryRow({ entry, now, isNew }: Props): React.ReactNode {
  const dotColor =
    entry.who === "you"
      ? "var(--brass-hi)"
      : entry.who === "opponent"
        ? "rgba(245,170,140,0.85)"
        : "rgba(180,180,180,0.6)";
  return (
    <div
      className={`surface-walnut inset-brass-edge flex items-start gap-2.5 rounded-xl px-3 py-2 ${isNew ? "animate-history-row" : ""}`}
    >
      <span
        aria-hidden
        className="mt-1 size-2 shrink-0 rounded-full"
        style={{
          background: `radial-gradient(circle at 30% 30%, #ffe8b8, ${dotColor} 60%, var(--brass-deep))`,
          boxShadow:
            "0 0 3px rgba(245,217,138,0.55), inset 0 -0.5px 0.5px rgba(0,0,0,0.35)",
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <span
          className="text-[13px] leading-snug text-[var(--ink)]"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {entry.text}
        </span>
        <span
          className="type-micro-sm mt-0.5 text-[rgba(245,217,138,0.6)]"
        >
          {relativeTime(entry.ts, now)}
        </span>
      </div>
      {entry.points !== undefined && entry.points > 0 ? (
        <span
          className="surface-brass shrink-0 rounded-full px-2 py-0.5 tabular-nums text-[12px] font-bold text-[#1a0f08]"
          style={{ fontFamily: "var(--font-display)" }}
        >
          +{entry.points}
        </span>
      ) : null}
    </div>
  );
}
