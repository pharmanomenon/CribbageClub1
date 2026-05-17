interface Props {
  size?: "sm" | "md";
  rotate?: number;
}

/**
 * Single shared component for any face-down card (POLISH §7).
 * Deep crimson radial gradient + brass corner filigree + centre crown jewels.
 */
export function CardBack({ size = "md", rotate = 0 }: Props): React.ReactNode {
  const dims = size === "md" ? { w: 58, h: 84 } : { w: 44, h: 62 };
  return (
    <div
      className="card-back relative inline-block rounded-[7px]"
      style={{ width: dims.w, height: dims.h, transform: `rotate(${rotate}deg)` }}
      aria-hidden
    >
      {/* Corner filigrees */}
      {(
        [
          [4, 4],
          [dims.w - 11, 4],
          [4, dims.h - 13],
          [dims.w - 11, dims.h - 13],
        ] as const
      ).map(([x, y], i) => (
        <span
          key={i}
          className="absolute text-[11px]"
          style={{
            left: x,
            top: y,
            color: "var(--brass-hi)",
            opacity: 0.85,
            textShadow: "0 0 4px rgba(245,217,138,0.5)",
          }}
        >
          ✦
        </span>
      ))}
      {/* Centre crown */}
      <svg
        width="24"
        height="18"
        viewBox="0 0 22 16"
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <defs>
          <linearGradient id="cardBackCrown" x1="0" y1="0" x2="0" y2="100%">
            <stop offset="0%" stopColor="var(--brass-hi)" />
            <stop offset="55%" stopColor="var(--brass)" />
            <stop offset="100%" stopColor="var(--brass-deep)" />
          </linearGradient>
        </defs>
        <path
          d="M3 14 L4.5 4 L8 10 L12 2 L16 10 L19.5 4 L21 14 Z"
          fill="url(#cardBackCrown)"
          stroke="var(--brass-shadow)"
          strokeWidth="0.5"
        />
        <circle cx="5.5" cy="5" r="0.9" fill="rgba(255,235,180,0.95)" />
        <circle cx="12" cy="3" r="1.0" fill="rgba(255,235,180,0.95)" />
        <circle cx="18.5" cy="5" r="0.9" fill="rgba(255,235,180,0.95)" />
      </svg>
    </div>
  );
}
