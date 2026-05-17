import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  size?: "sm" | "md" | "lg";
}

/** Pure-SVG laurel branches flanking child content (POLISH §9). */
export function LaurelBadge({ children, size = "md" }: Props): React.ReactNode {
  const dims = size === "lg"
    ? { w: 44, h: 80, gap: 3 }
    : size === "sm"
      ? { w: 28, h: 50, gap: 2 }
      : { w: 36, h: 64, gap: 2 };
  return (
    <div className="flex items-center justify-center" style={{ gap: dims.gap * 2 }}>
      <LaurelBranch side="left" w={dims.w} h={dims.h} />
      <div className="px-1">{children}</div>
      <LaurelBranch side="right" w={dims.w} h={dims.h} />
    </div>
  );
}

function LaurelBranch({
  side,
  w,
  h,
}: {
  side: "left" | "right";
  w: number;
  h: number;
}): React.ReactNode {
  const gradId = `laurelGrad-${side}`;
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 36 64"
      aria-hidden
      style={{
        transform: side === "right" ? "scaleX(-1)" : undefined,
        filter: "drop-shadow(0 1px 1px rgba(0,0,0,0.5))",
      }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="100%">
          <stop offset="0%" stopColor="var(--brass-hi)" />
          <stop offset="55%" stopColor="var(--brass)" />
          <stop offset="100%" stopColor="var(--brass-deep)" />
        </linearGradient>
      </defs>
      {/* Stem + small twigs (the branch line). */}
      <g stroke={`url(#${gradId})`} strokeWidth="1.3" strokeLinecap="round" fill="none">
        <path d="M30 4 C 22 18, 18 32, 18 60" />
        {[10, 18, 26, 34, 42, 50].map((y, i) => (
          <path key={i} d={`M${22 - i * 0.6} ${y} q -8 -3 -12 -7`} opacity="0.85" />
        ))}
      </g>
      {/* Leaves as filled ellipses with the brass gradient. */}
      <g fill={`url(#${gradId})`}>
        {[10, 18, 26, 34, 42, 50].map((y, i) => (
          <ellipse
            key={i}
            cx={14 - i * 1.4}
            cy={y - 4}
            rx={4.4}
            ry={1.8}
            transform={`rotate(-30 ${14 - i * 1.4} ${y - 4})`}
            opacity="0.92"
          />
        ))}
      </g>
    </svg>
  );
}
