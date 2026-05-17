import { describe, it, expect } from "vitest";
import { scoreToXY, BOARD_W } from "../geometry";

describe("scoreToXY — serpentine turn points (CLAUDE.md §6.4)", () => {
  it("score 0 sits at the start gate, row 0, direction right", () => {
    const p = scoreToXY(0, 1);
    expect(p.row).toBe(0);
    expect(p.direction).toBe("right");
  });

  it("score 1 is the first hole of row 0, direction right", () => {
    const p = scoreToXY(1, 1);
    expect(p.row).toBe(0);
    expect(p.direction).toBe("right");
  });

  it("score 30 still in row 0", () => {
    const p = scoreToXY(30, 1);
    expect(p.row).toBe(0);
    expect(p.direction).toBe("right");
  });

  it("score 31 is in row 0 (still) — row break is at 41 not 31", () => {
    const p = scoreToXY(31, 1);
    expect(p.row).toBe(0);
  });

  it("score 40 is the last hole of row 0", () => {
    const p = scoreToXY(40, 1);
    expect(p.row).toBe(0);
    expect(p.direction).toBe("right");
  });

  it("score 41 turns into row 1, direction left", () => {
    const p = scoreToXY(41, 1);
    expect(p.row).toBe(1);
    expect(p.direction).toBe("left");
  });

  it("score 60 is mid-row 1", () => {
    const p = scoreToXY(60, 1);
    expect(p.row).toBe(1);
    expect(p.direction).toBe("left");
  });

  it("score 61 still in row 1", () => {
    const p = scoreToXY(61, 1);
    expect(p.row).toBe(1);
  });

  it("score 80 is the last hole of row 1", () => {
    const p = scoreToXY(80, 1);
    expect(p.row).toBe(1);
    expect(p.direction).toBe("left");
  });

  it("score 81 turns into row 2, direction right", () => {
    const p = scoreToXY(81, 1);
    expect(p.row).toBe(2);
    expect(p.direction).toBe("right");
  });

  it("score 90 is mid-row 2", () => {
    const p = scoreToXY(90, 1);
    expect(p.row).toBe(2);
  });

  it("score 91 still in row 2", () => {
    const p = scoreToXY(91, 1);
    expect(p.row).toBe(2);
  });

  it("score 120 is the last hole of row 2", () => {
    const p = scoreToXY(120, 1);
    expect(p.row).toBe(2);
    expect(p.direction).toBe("right");
  });

  it("score 121 is the finish position — just past hole 120 on row 2", () => {
    const p120 = scoreToXY(120, 1);
    const p121 = scoreToXY(121, 1);
    expect(p121.row).toBe(2);
    expect(p121.direction).toBe("right");
    expect(p121.x).toBeGreaterThan(p120.x);
    expect(p121.y).toBe(p120.y);
    expect(p121.x).toBeLessThan(BOARD_W);
  });

  it("lanes shift y vertically: lane 1 sits below lane 0", () => {
    const top = scoreToXY(10, 0);
    const bot = scoreToXY(10, 1);
    expect(bot.y).toBeGreaterThan(top.y);
    expect(bot.x).toBe(top.x);
  });

  it("x for hole 1 equals x for hole 80 (both at row's start when traveling outward, mirrored on row 1)", () => {
    const a = scoreToXY(1, 1);
    const b = scoreToXY(80, 1); // row 1 ends at the LEFT (last lap, going leftward)
    expect(a.x).toBeCloseTo(b.x, 6);
  });
});
