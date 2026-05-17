import { memo } from "react";
import { BOARD_H, BOARD_W, eachHole, laneStripe } from "@/lib/board/geometry";

interface Props {
  /** Per-skin lane tint colors (full rgba with alpha baked in). */
  laneTints: { upperHex: string; lowerHex: string };
}

/**
 * Routed channels + 120 × 2 drilled peg holes + brass lane separators
 * between rows. Memoized — re-renders only when lane tints change (skin
 * switch). The pegs are positioned over it by BoardPegs.
 *
 * Drilled holes are rendered as 3D: outer brass rim, inner black shadow,
 * tiny top-edge highlight — they read as machined into the wood.
 */
function BoardChannelImpl({ laneTints }: Props): React.ReactNode {
  const holes = eachHole();
  return (
    <g>
      <defs>
        {/* Brass lane separator rail — thin horizontal strip with gradient. */}
        <linearGradient id="laneRailGrad" x1="0" y1="0" x2="0" y2="100%">
          <stop offset="0%" stopColor="var(--brass-hi)" stopOpacity="0.55" />
          <stop offset="50%" stopColor="var(--brass)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--brass-deep)" stopOpacity="0.35" />
        </linearGradient>
        {/* Inner peg-hole shadow gradient. */}
        <radialGradient id="holeGrad" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="rgba(0,0,0,0.5)" />
          <stop offset="80%" stopColor="rgba(0,0,0,0.95)" />
          <stop offset="100%" stopColor="rgba(0,0,0,1)" />
        </radialGradient>
      </defs>

      {/* Lane tint backgrounds — three rows × two sub-lanes each. Rect
          rects come from `laneStripe()` in geometry.ts so the colored
          paths stay centered on the hole rows even if padding changes.
          Colors come from the active board skin. */}
      {([0, 1, 2] as const).map((row) => {
        const upper = laneStripe(row, 0);
        const lower = laneStripe(row, 1);
        return (
          <g key={row}>
            <rect
              x={upper.x}
              y={upper.y}
              width={upper.width}
              height={upper.height}
              rx={5}
              fill={laneTints.upperHex}
            />
            <rect
              x={lower.x}
              y={lower.y}
              width={lower.width}
              height={lower.height}
              rx={5}
              fill={laneTints.lowerHex}
            />
          </g>
        );
      })}

      {/* Brass lane separator rails — between rows 0/1 and rows 1/2. */}
      {[0, 1].map((i) => (
        <g key={i}>
          <rect
            x={18}
            y={28 + (i + 1) * 56 - 13}
            width={BOARD_W - 36}
            height={2.5}
            rx={1}
            fill="url(#laneRailGrad)"
          />
          {/* Brass nail-heads at each end. */}
          <circle
            cx={20}
            cy={28 + (i + 1) * 56 - 12}
            r={1.5}
            fill="var(--brass)"
            stroke="var(--brass-deep)"
            strokeWidth="0.3"
          />
          <circle
            cx={BOARD_W - 20}
            cy={28 + (i + 1) * 56 - 12}
            r={1.5}
            fill="var(--brass)"
            stroke="var(--brass-deep)"
            strokeWidth="0.3"
          />
        </g>
      ))}

      {/* The 120 × 2 drilled peg holes — 3D machined effect. */}
      {holes.map(({ score, lane, pos }) => (
        <g key={`${score}-${lane}`}>
          {/* Outer brass rim. */}
          <circle
            cx={pos.x}
            cy={pos.y}
            r={2.8}
            fill="none"
            stroke="rgba(245,217,138,0.32)"
            strokeWidth={0.6}
          />
          {/* Inner shadow well. */}
          <circle cx={pos.x} cy={pos.y} r={2.2} fill="url(#holeGrad)" />
          {/* Tiny top-edge highlight (light catches the rim). */}
          <ellipse
            cx={pos.x}
            cy={pos.y - 1.1}
            rx={1.4}
            ry={0.35}
            fill="rgba(255,235,180,0.35)"
          />
        </g>
      ))}
    </g>
  );
}

export const BoardChannel = memo(BoardChannelImpl);

export { BOARD_H, BOARD_W };
