/**
 * Pure score → coordinate math for the cribbage board.
 *
 * 3-row serpentine: 120 scoring holes across 3 rows of 40, with a start
 * gate at score 0 (just before hole 1) and a finish position at 121
 * (just past hole 120).
 *   - Row 0 (top):    holes  1 →  40 (direction = "right")
 *   - Row 1 (middle): holes 80 → 41 (direction = "left")
 *   - Row 2 (bottom): holes 81 → 120 (direction = "right")
 *   - Score 121:       row 2, just past hole 120 (the finish cap)
 *
 * Each row carries two parallel sub-lanes (lane 0 = upper / opponent by
 * convention, lane 1 = lower / viewer), so each seat can find their lane.
 *
 * Coordinates are in the board's own viewBox (0..BOARD_W, 0..BOARD_H).
 * No DOM, no framework — unit-testable with zero mocks. (CLAUDE.md §6.4)
 */

export const BOARD_W = 600;
export const BOARD_H = 220;

// Layout constants.
const SIDE_PAD = 36;          // padding from board edges to first hole
const ROW_GAP = 56;           // vertical distance between row centers
const LANE_GAP = 14;          // vertical distance between two sub-lanes within a row
const TOP_PAD = 36;           // y of row 0's lane-1 (viewer) row center is TOP_PAD + LANE_GAP/2
const HOLES_PER_ROW = 40;

// Derived hole pitch — exposed for the channel renderer (memoized).
const trackWidth = BOARD_W - SIDE_PAD * 2;
export const HOLE_PITCH = trackWidth / (HOLES_PER_ROW - 1);

export type Direction = "right" | "left";
export type Lane = 0 | 1;

export interface PegPosition {
  x: number;
  y: number;
  row: 0 | 1 | 2;
  lane: Lane;
  direction: Direction;
}

/** Coordinates for `score`. Lane 1 (viewer) sits below lane 0 (opponent). */
export function scoreToXY(score: number, lane: Lane): PegPosition {
  if (score < 0) score = 0;
  if (score > 121) score = 121;

  if (score === 121) {
    // Finish — just past hole 120 on the bottom-right, so the winning
    // peg makes a clear final step beyond the serpentine.
    return {
      x: SIDE_PAD + (HOLES_PER_ROW - 1) * HOLE_PITCH + HOLE_PITCH * 0.7,
      y: rowCenter(2, lane),
      row: 2,
      lane,
      direction: "right",
    };
  }
  if (score === 0) {
    // Start gate — at the left edge of row 0, just before hole 1.
    return {
      x: SIDE_PAD - HOLE_PITCH * 0.6,
      y: rowCenter(0, lane),
      row: 0,
      lane,
      direction: "right",
    };
  }

  // Holes 1..120 distribute across 3 rows of 40.
  const idx = score - 1;
  const row = Math.floor(idx / HOLES_PER_ROW) as 0 | 1 | 2;
  const offset = idx % HOLES_PER_ROW;
  const direction: Direction = row === 1 ? "left" : "right";
  const x =
    direction === "right"
      ? SIDE_PAD + offset * HOLE_PITCH
      : SIDE_PAD + (HOLES_PER_ROW - 1 - offset) * HOLE_PITCH;
  const y = rowCenter(row, lane);
  return { x, y, row, lane, direction };
}

function rowCenter(row: 0 | 1 | 2, lane: Lane): number {
  const baseY = TOP_PAD + row * ROW_GAP;
  // S-shape: swap lane positions on the middle row so each player's
  // track snakes continuously through the three rows (top → bottom →
  // top, and its mirror). Pure geometry — `scoreToXY`, `eachHole`, and
  // `laneStripe` all call this, so peg positions, hole positions, and
  // colored lane stripes follow automatically.
  const effectiveLane: Lane = row === 1 ? ((1 - lane) as Lane) : lane;
  return baseY + (effectiveLane === 0 ? 0 : LANE_GAP);
}

/** Generator: every hole coordinate in score-ascending order, for both lanes. */
export function eachHole(): { score: number; lane: Lane; pos: PegPosition }[] {
  const out: { score: number; lane: Lane; pos: PegPosition }[] = [];
  for (let s = 1; s <= 120; s++) {
    out.push({ score: s, lane: 0, pos: scoreToXY(s, 0) });
    out.push({ score: s, lane: 1, pos: scoreToXY(s, 1) });
  }
  return out;
}

/**
 * Vertical extent of the colored lane stripe drawn behind each row of holes.
 * Slightly taller than a hole diameter so the holes read as "inside" the lane.
 */
export const LANE_STRIPE_HEIGHT = 12;

/**
 * Rect for the colored lane stripe behind one (row, lane) line of holes.
 * Centers vertically on the lane's hole row and extends slightly past the
 * first and last hole horizontally. Single source of truth for the channel
 * renderer — keeps lane tints in lockstep with hole positions.
 */
export function laneStripe(
  row: 0 | 1 | 2,
  lane: Lane,
): { x: number; y: number; width: number; height: number } {
  const cy = rowCenter(row, lane);
  const xPad = HOLE_PITCH * 0.6;
  return {
    x: SIDE_PAD - xPad,
    y: cy - LANE_STRIPE_HEIGHT / 2,
    width: trackWidth + xPad * 2,
    height: LANE_STRIPE_HEIGHT,
  };
}
