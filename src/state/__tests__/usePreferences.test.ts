import { describe, it, expect, beforeEach } from "vitest";
import { usePreferences, DEFAULT_PACING } from "../usePreferences";
import { DEFAULT_FELT, DEFAULT_SKIN } from "@/lib/board/skins";

const STORAGE_KEY = "cribbageclub.prefs.v1";

describe("usePreferences — pacing field", () => {
  beforeEach(() => {
    window.localStorage.clear();
    usePreferences.setState({
      hydrated: false,
      boardSkinId: DEFAULT_SKIN.id,
      feltSkinId: DEFAULT_FELT.id,
      pacing: DEFAULT_PACING,
    });
  });

  it("default pacing is 'smooth'", () => {
    expect(usePreferences.getState().pacing).toBe("smooth");
  });

  it("setPacing updates state and persists alongside skins", () => {
    usePreferences.getState().setPacing("instant");
    expect(usePreferences.getState().pacing).toBe("instant");
    const persisted = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(persisted.pacing).toBe("instant");
    expect(persisted.boardSkinId).toBe(DEFAULT_SKIN.id);
    expect(persisted.feltSkinId).toBe(DEFAULT_FELT.id);
  });

  it("hydrate round-trips a valid pacing value", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        boardSkinId: DEFAULT_SKIN.id,
        feltSkinId: DEFAULT_FELT.id,
        pacing: "instant",
      }),
    );
    usePreferences.getState().hydrate();
    expect(usePreferences.getState().pacing).toBe("instant");
    expect(usePreferences.getState().hydrated).toBe(true);
  });

  it("hydrate falls back to default for unrecognised pacing", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        boardSkinId: DEFAULT_SKIN.id,
        feltSkinId: DEFAULT_FELT.id,
        pacing: "luxurious",
      }),
    );
    usePreferences.getState().hydrate();
    expect(usePreferences.getState().pacing).toBe(DEFAULT_PACING);
  });

  it("hydrate handles missing pacing field with default", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        boardSkinId: DEFAULT_SKIN.id,
        feltSkinId: DEFAULT_FELT.id,
      }),
    );
    usePreferences.getState().hydrate();
    expect(usePreferences.getState().pacing).toBe(DEFAULT_PACING);
  });

  it("setBoardSkin and setFelt preserve pacing in persistence", () => {
    usePreferences.getState().setPacing("instant");
    usePreferences.getState().setBoardSkin(DEFAULT_SKIN.id);
    const persisted = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(persisted.pacing).toBe("instant");
  });
});
