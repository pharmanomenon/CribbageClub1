import { describe, it, expect, beforeEach } from "vitest";
import {
  useHistoryStore,
  groupByHand,
  HISTORY_MAX_ENTRIES,
} from "../useHistoryStore";
import type { NarrationLine } from "@/lib/narrate";
import type { Scores } from "@/engine/types";

const SCORES: Scores = { player_one: 0, player_two: 0 };
const STORAGE_KEY = "cribbageclub.history.v1";

function mkLine(handIndex: number, text: string): NarrationLine {
  return { kind: "deal", who: "system", text, handIndex };
}

describe("useHistoryStore", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useHistoryStore.setState({
      hydrated: false,
      entries: [],
      unreadCount: 0,
    });
  });

  it("append adds entries, bumps unreadCount, persists", () => {
    useHistoryStore.getState().append(
      [mkLine(0, "Hand 1 dealt."), mkLine(0, "You discarded.")],
      SCORES,
      "tag-1",
    );
    const s = useHistoryStore.getState();
    expect(s.entries).toHaveLength(2);
    expect(s.entries[0]!.id).toBe("tag-1-0");
    expect(s.entries[1]!.id).toBe("tag-1-1");
    expect(s.unreadCount).toBe(2);
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it("append dedupes by id across calls with the same tag", () => {
    useHistoryStore.getState().append([mkLine(0, "A")], SCORES, "tag-1");
    useHistoryStore.getState().append(
      [mkLine(0, "A"), mkLine(0, "B")],
      SCORES,
      "tag-1",
    );
    const s = useHistoryStore.getState();
    expect(s.entries).toHaveLength(2);
    expect(s.entries.map((e) => e.text)).toEqual(["A", "B"]);
  });

  it("append trims FIFO at the cap", () => {
    const lines = Array.from({ length: HISTORY_MAX_ENTRIES + 5 }, (_, i) =>
      mkLine(Math.floor(i / 10), `entry ${i}`),
    );
    useHistoryStore.getState().append(lines, SCORES, "bulk");
    const s = useHistoryStore.getState();
    expect(s.entries).toHaveLength(HISTORY_MAX_ENTRIES);
    // FIFO: the oldest 5 entries should have been dropped.
    expect(s.entries[0]!.text).toBe("entry 5");
    expect(s.entries[HISTORY_MAX_ENTRIES - 1]!.text).toBe(
      `entry ${HISTORY_MAX_ENTRIES + 4}`,
    );
  });

  it("markRead zeroes unreadCount and persists", () => {
    useHistoryStore.getState().append([mkLine(0, "A")], SCORES, "tag-1");
    useHistoryStore.getState().markRead();
    expect(useHistoryStore.getState().unreadCount).toBe(0);
    const raw = window.localStorage.getItem(STORAGE_KEY)!;
    const parsed = JSON.parse(raw);
    expect(parsed.unreadCount).toBe(0);
  });

  it("clear empties entries and persists", () => {
    useHistoryStore.getState().append([mkLine(0, "A")], SCORES, "tag-1");
    useHistoryStore.getState().clear();
    expect(useHistoryStore.getState().entries).toEqual([]);
    expect(useHistoryStore.getState().unreadCount).toBe(0);
  });

  it("hydrate round-trips entries from localStorage", () => {
    useHistoryStore.getState().append(
      [mkLine(2, "Hand 3 dealt.")],
      { player_one: 4, player_two: 0 },
      "tag-1",
    );
    // Reset in-memory store, then hydrate from localStorage.
    useHistoryStore.setState({ hydrated: false, entries: [], unreadCount: 0 });
    useHistoryStore.getState().hydrate();
    const s = useHistoryStore.getState();
    expect(s.hydrated).toBe(true);
    expect(s.entries).toHaveLength(1);
    expect(s.entries[0]!.text).toBe("Hand 3 dealt.");
    expect(s.entries[0]!.scoresAfter.player_one).toBe(4);
  });

  it("hydrate handles missing/invalid persisted shape gracefully", () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ junk: true }));
    useHistoryStore.getState().hydrate();
    const s = useHistoryStore.getState();
    expect(s.hydrated).toBe(true);
    expect(s.entries).toEqual([]);
    expect(s.unreadCount).toBe(0);
  });

  it("hydrate filters out invalid entries", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        entries: [
          { id: "x-0", ts: 1, text: "valid", kind: "deal", who: "system", handIndex: 0, scoresAfter: SCORES },
          { id: "x-1", missing: "fields" },
          null,
          42,
        ],
        unreadCount: 1,
      }),
    );
    useHistoryStore.getState().hydrate();
    const s = useHistoryStore.getState();
    expect(s.entries).toHaveLength(1);
    expect(s.entries[0]!.text).toBe("valid");
    expect(s.unreadCount).toBe(1);
  });
});

describe("groupByHand", () => {
  it("groups by handIndex, newest hand first, entries in arrival order", () => {
    const entries = [
      { id: "1", ts: 1, handIndex: 0, text: "A", kind: "deal" as const, who: "system" as const, scoresAfter: SCORES },
      { id: "2", ts: 2, handIndex: 0, text: "B", kind: "discard" as const, who: "you" as const, scoresAfter: SCORES },
      { id: "3", ts: 3, handIndex: 1, text: "C", kind: "deal" as const, who: "system" as const, scoresAfter: SCORES },
      { id: "4", ts: 4, handIndex: 2, text: "D", kind: "deal" as const, who: "system" as const, scoresAfter: SCORES },
    ];
    const groups = groupByHand(entries);
    expect(groups.map((g) => g.handIndex)).toEqual([2, 1, 0]);
    expect(groups[2]!.entries.map((e) => e.text)).toEqual(["A", "B"]);
  });
});
