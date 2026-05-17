import { create } from "zustand";
import type { Scores, Seat } from "@/engine/types";
import type { NarrationLine } from "@/lib/narrate";

/**
 * Append-only narration log for the player's reference. Separate from
 * `useGameStore` (which is canonical game state per INV-5) and from
 * `LocalTransport`'s save (which is the engine's serialised state). History
 * is UX-only and has its own lifecycle, its own storage key, and its own
 * forward-migration. Capped FIFO at 200 entries.
 *
 * INV-15 migration template: persisted shape is validated; missing fields
 * fall back to safe defaults. No persisted save should crash the renderer.
 */

const STORAGE_KEY = "cribbageclub.history.v1";
const MAX_ENTRIES = 200;

export interface HistoryEntry extends NarrationLine {
  id: string;
  ts: number;
  scoresAfter: Scores;
}

interface HistoryState {
  hydrated: boolean;
  entries: HistoryEntry[];
  unreadCount: number;
  hydrate: () => void;
  append: (
    lines: NarrationLine[],
    scoresAfter: Scores,
    sequenceTag: string,
  ) => void;
  markRead: () => void;
  clear: () => void;
}

interface PersistedHistory {
  entries?: unknown;
  unreadCount?: unknown;
}

function isHistoryEntry(v: unknown): v is HistoryEntry {
  if (!v || typeof v !== "object") return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e.id === "string" &&
    typeof e.ts === "number" &&
    typeof e.text === "string" &&
    typeof e.kind === "string" &&
    typeof e.who === "string" &&
    typeof e.handIndex === "number" &&
    !!e.scoresAfter &&
    typeof e.scoresAfter === "object"
  );
}

function readPersisted(): PersistedHistory | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedHistory;
  } catch {
    return null;
  }
}

function writePersisted(state: { entries: HistoryEntry[]; unreadCount: number }): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Quota / private mode — history still applies for this session.
  }
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  hydrated: false,
  entries: [],
  unreadCount: 0,

  hydrate: () => {
    const parsed = readPersisted();
    if (!parsed) {
      set({ hydrated: true });
      return;
    }
    const entries: HistoryEntry[] = Array.isArray(parsed.entries)
      ? (parsed.entries as unknown[]).filter(isHistoryEntry).slice(-MAX_ENTRIES)
      : [];
    const unreadCount =
      typeof parsed.unreadCount === "number" && parsed.unreadCount >= 0
        ? Math.min(parsed.unreadCount, entries.length)
        : 0;
    set({ hydrated: true, entries, unreadCount });
  },

  append: (lines, scoresAfter, sequenceTag) => {
    if (lines.length === 0) return;
    const existingIds = new Set(get().entries.map((e) => e.id));
    const now = Date.now();
    const fresh: HistoryEntry[] = [];
    lines.forEach((line, i) => {
      const id = `${sequenceTag}-${i}`;
      if (existingIds.has(id)) return; // dedupe — belt-and-braces with newGame clear
      fresh.push({
        ...line,
        id,
        ts: now,
        scoresAfter,
      });
    });
    if (fresh.length === 0) return;
    const next = [...get().entries, ...fresh];
    const trimmed = next.length > MAX_ENTRIES ? next.slice(-MAX_ENTRIES) : next;
    const unreadCount = get().unreadCount + fresh.length;
    set({ entries: trimmed, unreadCount });
    writePersisted({ entries: trimmed, unreadCount });
  },

  markRead: () => {
    if (get().unreadCount === 0) return;
    set({ unreadCount: 0 });
    writePersisted({ entries: get().entries, unreadCount: 0 });
  },

  clear: () => {
    set({ entries: [], unreadCount: 0 });
    writePersisted({ entries: [], unreadCount: 0 });
  },
}));

/** Group entries by handIndex, newest hand first; entries within a hand are
 *  in arrival order (oldest first within the hand). */
export function groupByHand(entries: readonly HistoryEntry[]): {
  handIndex: number;
  entries: HistoryEntry[];
}[] {
  const map = new Map<number, HistoryEntry[]>();
  for (const e of entries) {
    const arr = map.get(e.handIndex) ?? [];
    arr.push(e);
    map.set(e.handIndex, arr);
  }
  return [...map.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([handIndex, entries]) => ({ handIndex, entries }));
}

export const HISTORY_MAX_ENTRIES = MAX_ENTRIES;
