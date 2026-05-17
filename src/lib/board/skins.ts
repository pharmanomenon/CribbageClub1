import type { CSSProperties } from "react";

/**
 * Two parallel skin families (POLISH §13):
 *
 *   - BoardSkin: the peg-track well in CribbageBoard. 4 options.
 *   - FeltSkin:  the play-area felt below the board in GameStage. 4 options.
 *
 * They are picked independently from the Settings overlay and persisted
 * independently in usePreferences. Old saved ids that no longer match the
 * current union (e.g. a board id from a prior felt-only lineup) fall back
 * to the corresponding `DEFAULT_*` via the `isXSkinId` validators.
 *
 * Every photographic texture is rendered at `normal` blend mode so the
 * photo's true colors drive the visual (multiply/overlay against dark
 * bases was darkening medium-toned textures into near-black).
 */

// ───────────────────────────── Board skins ──────────────────────────────

export type BoardSkinId =
  | "walnut_classic"
  | "aged_leather"
  | "dark_walnut_wood"
  | "emerald_felt";

export interface BoardSkin {
  id: BoardSkinId;
  name: string;
  blurb: string;
  /** Base gradient for the peg-track well — paints under any texture. */
  well: { topHex: string; midHex: string; bottomHex: string };
  texture?: {
    src: string;
    blendMode?: CSSProperties["mixBlendMode"];
    opacity?: number;
  };
  /** Per-skin brass tokens (currently unused by the renderer; reserved for v2). */
  brass: { hi: string; mid: string; lo: string; deep: string };
  /** Lane tint colors — per-skin so red/blue stay readable against each material. */
  laneTints: { upperHex: string; lowerHex: string };
  lighting?: { highlightHex: string; shadowHex: string };
}

const BRASS_DEFAULT = {
  hi: "#f5d98a",
  mid: "#d4b06a",
  lo: "#b8862b",
  deep: "#8a6a2a",
} as const;

export const WALNUT_CLASSIC: BoardSkin = {
  id: "walnut_classic",
  name: "Walnut Classic",
  blurb: "Honey-grain hardwood",
  well: { topHex: "#a87248", midHex: "#8a5a38", bottomHex: "#6b4028" },
  brass: { ...BRASS_DEFAULT },
  laneTints: {
    upperHex: "rgba(200, 50, 61, 0.32)",
    lowerHex: "rgba(43, 93, 184, 0.32)",
  },
};

export const AGED_LEATHER: BoardSkin = {
  id: "aged_leather",
  name: "Aged Leather",
  blurb: "Hand-stitched tan hide",
  well: { topHex: "#8a5a3a", midHex: "#6b4028", bottomHex: "#4a2818" },
  texture: {
    src: "/textures/aged_leather.png",
    blendMode: "multiply",
    opacity: 0.85,
  },
  brass: { ...BRASS_DEFAULT },
  laneTints: {
    upperHex: "rgba(220, 60, 70, 0.36)",
    lowerHex: "rgba(60, 110, 200, 0.34)",
  },
  lighting: {
    highlightHex: "rgba(245, 217, 138, 0.18)",
    shadowHex: "rgba(20, 10, 4, 0.35)",
  },
};

export const DARK_WALNUT_WOOD: BoardSkin = {
  id: "dark_walnut_wood",
  name: "Dark Walnut",
  blurb: "Heirloom polished grain",
  well: { topHex: "#3a1f10", midHex: "#2a1408", bottomHex: "#150a04" },
  texture: {
    src: "/textures/dark_walnut_wood.png",
    // `normal` so the photo's real tone drives the visual; previous
    // `overlay` was multiplying it down against the dark base into near-black.
    blendMode: "normal",
    opacity: 1,
  },
  brass: { ...BRASS_DEFAULT },
  laneTints: {
    upperHex: "rgba(220, 70, 80, 0.42)",
    lowerHex: "rgba(70, 130, 220, 0.40)",
  },
  lighting: {
    highlightHex: "rgba(220, 200, 170, 0.14)",
    shadowHex: "rgba(0, 0, 0, 0.22)",
  },
};

export const EMERALD_FELT: BoardSkin = {
  id: "emerald_felt",
  name: "Emerald Felt",
  blurb: "Tournament green nap",
  well: { topHex: "#2c5f3a", midHex: "#1f422a", bottomHex: "#14271a" },
  texture: {
    src: "/textures/emerald_green_felt.png",
    blendMode: "soft-light",
    opacity: 0.95,
  },
  brass: { ...BRASS_DEFAULT },
  laneTints: {
    upperHex: "rgba(220, 60, 70, 0.40)",
    lowerHex: "rgba(60, 110, 200, 0.40)",
  },
  lighting: {
    highlightHex: "rgba(245, 217, 138, 0.10)",
    shadowHex: "rgba(10, 20, 12, 0.45)",
  },
};

export const ALL_SKINS: readonly BoardSkin[] = [
  WALNUT_CLASSIC,
  AGED_LEATHER,
  DARK_WALNUT_WOOD,
  EMERALD_FELT,
];

export const DEFAULT_SKIN: BoardSkin = WALNUT_CLASSIC;

const SKIN_BY_ID: Record<BoardSkinId, BoardSkin> = {
  walnut_classic: WALNUT_CLASSIC,
  aged_leather: AGED_LEATHER,
  dark_walnut_wood: DARK_WALNUT_WOOD,
  emerald_felt: EMERALD_FELT,
};

export function getSkinById(id: BoardSkinId): BoardSkin {
  return SKIN_BY_ID[id] ?? DEFAULT_SKIN;
}

export function isBoardSkinId(v: unknown): v is BoardSkinId {
  return (
    v === "walnut_classic" ||
    v === "aged_leather" ||
    v === "dark_walnut_wood" ||
    v === "emerald_felt"
  );
}

// ─────────────────────────────── Felt skins ─────────────────────────────

export type FeltSkinId =
  | "tournament_green"
  | "blue_felt"
  | "black_felt"
  | "red_felt";

export interface FeltSkin {
  id: FeltSkinId;
  name: string;
  blurb: string;
  /** Base color gradient for the play-area felt — paints under the texture. */
  felt: { topHex: string; midHex: string; bottomHex: string };
  texture: {
    src: string;
    blendMode?: CSSProperties["mixBlendMode"];
    opacity?: number;
  };
  lighting?: { highlightHex: string; shadowHex: string };
}

const GENTLE_LIGHTING = {
  highlightHex: "rgba(245, 217, 138, 0.10)",
  shadowHex: "rgba(0, 0, 0, 0.18)",
} as const;

export const TOURNAMENT_GREEN: FeltSkin = {
  id: "tournament_green",
  name: "Tournament Green",
  blurb: "Classic poker felt",
  felt: { topHex: "#2c5f3a", midHex: "#1f422a", bottomHex: "#14271a" },
  texture: {
    src: "/textures/tournament green felt _play area.png?v=1",
    blendMode: "normal",
    opacity: 1,
  },
  lighting: { ...GENTLE_LIGHTING },
};

export const BLUE_FELT: FeltSkin = {
  id: "blue_felt",
  name: "Royal Blue",
  blurb: "Cool tournament blue",
  felt: { topHex: "#2c3f6f", midHex: "#1f2f54", bottomHex: "#14213a" },
  texture: {
    src: "/textures/blu efelt_play area.png?v=1",
    blendMode: "normal",
    opacity: 1,
  },
  lighting: { ...GENTLE_LIGHTING },
};

export const BLACK_FELT: FeltSkin = {
  id: "black_felt",
  name: "Midnight Black",
  blurb: "Sleek modern felt",
  felt: { topHex: "#2a2a2a", midHex: "#1a1a1a", bottomHex: "#0a0a0a" },
  texture: {
    src: "/textures/black felt_play area.png?v=1",
    blendMode: "normal",
    opacity: 1,
  },
  lighting: { ...GENTLE_LIGHTING },
};

export const RED_FELT: FeltSkin = {
  id: "red_felt",
  name: "Casino Red",
  blurb: "Bold crimson felt",
  felt: { topHex: "#7a2a30", midHex: "#5c1f24", bottomHex: "#3a1418" },
  texture: {
    src: "/textures/red felt_play area.png?v=1",
    blendMode: "normal",
    opacity: 1,
  },
  lighting: { ...GENTLE_LIGHTING },
};

export const ALL_FELTS: readonly FeltSkin[] = [
  TOURNAMENT_GREEN,
  BLUE_FELT,
  BLACK_FELT,
  RED_FELT,
];

export const DEFAULT_FELT: FeltSkin = TOURNAMENT_GREEN;

const FELT_BY_ID: Record<FeltSkinId, FeltSkin> = {
  tournament_green: TOURNAMENT_GREEN,
  blue_felt: BLUE_FELT,
  black_felt: BLACK_FELT,
  red_felt: RED_FELT,
};

export function getFeltById(id: FeltSkinId): FeltSkin {
  return FELT_BY_ID[id] ?? DEFAULT_FELT;
}

export function isFeltSkinId(v: unknown): v is FeltSkinId {
  return (
    v === "tournament_green" ||
    v === "blue_felt" ||
    v === "black_felt" ||
    v === "red_felt"
  );
}
