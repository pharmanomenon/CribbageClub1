import { create } from "zustand";
import {
  DEFAULT_FELT,
  DEFAULT_SKIN,
  isBoardSkinId,
  isFeltSkinId,
  type BoardSkinId,
  type FeltSkinId,
} from "@/lib/board/skins";

/**
 * Cross-game user preferences (board skin, felt skin, animation pace, and
 * future visual settings).
 *
 * INV-4 compliance: the store is created with deterministic defaults so the
 * first server render and the first client render agree — no hydration
 * mismatch. Saved choices are loaded from localStorage post-mount via
 * `hydrate()` (called from AppShell).
 *
 * Storage key is namespaced to avoid colliding with LocalTransport's
 * `cribbageclub.solo.v1` (game state). Each saved field is validated
 * independently via its `isXSkinId` validator; unrecognized ids fall
 * back to the corresponding default. This handles users carrying an
 * id from a prior lineup that no longer exists.
 */

const STORAGE_KEY = "cribbageclub.prefs.v1";

export type Pacing = "smooth" | "instant";
export const DEFAULT_PACING: Pacing = "smooth";

function isPacing(v: unknown): v is Pacing {
  return v === "smooth" || v === "instant";
}

interface PrefsState {
  hydrated: boolean;
  boardSkinId: BoardSkinId;
  feltSkinId: FeltSkinId;
  pacing: Pacing;
  hydrate: () => void;
  setBoardSkin: (id: BoardSkinId) => void;
  setFelt: (id: FeltSkinId) => void;
  setPacing: (p: Pacing) => void;
}

interface PersistedPrefs {
  boardSkinId?: unknown;
  feltSkinId?: unknown;
  pacing?: unknown;
}

function readPersisted(): PersistedPrefs | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedPrefs;
  } catch {
    return null;
  }
}

function writePersisted(prefs: {
  boardSkinId: BoardSkinId;
  feltSkinId: FeltSkinId;
  pacing: Pacing;
}): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Safari private mode etc. — preference still applies for this session.
  }
}

export const usePreferences = create<PrefsState>((set, get) => ({
  hydrated: false,
  boardSkinId: DEFAULT_SKIN.id,
  feltSkinId: DEFAULT_FELT.id,
  pacing: DEFAULT_PACING,

  hydrate: () => {
    const parsed = readPersisted();
    if (!parsed) {
      set({ hydrated: true });
      return;
    }
    set({
      hydrated: true,
      boardSkinId: isBoardSkinId(parsed.boardSkinId)
        ? parsed.boardSkinId
        : DEFAULT_SKIN.id,
      feltSkinId: isFeltSkinId(parsed.feltSkinId)
        ? parsed.feltSkinId
        : DEFAULT_FELT.id,
      pacing: isPacing(parsed.pacing) ? parsed.pacing : DEFAULT_PACING,
    });
  },

  setBoardSkin: (id) => {
    set({ boardSkinId: id });
    writePersisted({
      boardSkinId: id,
      feltSkinId: get().feltSkinId,
      pacing: get().pacing,
    });
  },

  setFelt: (id) => {
    set({ feltSkinId: id });
    writePersisted({
      boardSkinId: get().boardSkinId,
      feltSkinId: id,
      pacing: get().pacing,
    });
  },

  setPacing: (p) => {
    set({ pacing: p });
    writePersisted({
      boardSkinId: get().boardSkinId,
      feltSkinId: get().feltSkinId,
      pacing: p,
    });
  },
}));
