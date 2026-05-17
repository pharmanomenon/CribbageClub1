import { scoreToXY } from "@/lib/board/geometry";

/**
 * Minimal board ornaments — clarity first.
 *   - Thin brass tick at the start (just left of hole 1)
 *   - Thin brass tick at the finish (just right of hole 120 / 121)
 *   - Brass skunk line at score 91 with a discreet "SKUNK" micro-label
 *
 * No more decorative diamond / disc / START / FINISH text — they overlapped
 * with the track and competed visually with the pegs.
 */
export function BoardOrnaments(): React.ReactNode {
  // Lane references for spanning the inter-lane rail height.
  const startTop = scoreToXY(0, 0);
  const startBot = scoreToXY(0, 1);
  const finishTop = scoreToXY(121, 0);
  const finishBot = scoreToXY(121, 1);
  const skunkTop = scoreToXY(91, 0);
  const skunkBot = scoreToXY(91, 1);

  return (
    <g>
      {/* Start tick — a thin brass bar in row 0, marking the gate. */}
      <line
        x1={startTop.x - 4}
        y1={startTop.y - 8}
        x2={startTop.x - 4}
        y2={startBot.y + 8}
        stroke="rgba(245,217,138,0.55)"
        strokeWidth={1.4}
        strokeLinecap="round"
      />

      {/* Finish cap — a slightly stronger brass bar in row 2, marking 121. */}
      <line
        x1={finishTop.x + 5}
        y1={finishTop.y - 9}
        x2={finishTop.x + 5}
        y2={finishBot.y + 9}
        stroke="rgba(245,217,138,0.78)"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      {/* Finish nail-head accent. */}
      <circle
        cx={finishTop.x + 5}
        cy={(finishTop.y + finishBot.y) / 2}
        r={1.8}
        fill="var(--brass-hi)"
        stroke="var(--brass-deep)"
        strokeWidth={0.4}
      />

      {/* Skunk line — dashed brass tick across both lanes at score 91,
          with a discreet micro-label below for instant recognition. */}
      <line
        x1={skunkTop.x}
        y1={skunkTop.y - 9}
        x2={skunkTop.x}
        y2={skunkBot.y + 9}
        stroke="rgba(245,217,138,0.55)"
        strokeWidth={1}
        strokeDasharray="2 2"
      />
      <text
        x={skunkTop.x}
        y={skunkBot.y + 18}
        textAnchor="middle"
        fontSize={6}
        fill="rgba(245,217,138,0.62)"
        fontFamily="var(--font-sans)"
        fontWeight={600}
        style={{ letterSpacing: "0.32em" }}
      >
        SKUNK
      </text>
    </g>
  );
}
