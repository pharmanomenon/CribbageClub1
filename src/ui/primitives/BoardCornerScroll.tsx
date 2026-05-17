interface Props {
  rotation: 0 | 90 | 180 | 270;
}

/**
 * Pure-SVG brass corner ornament — four of these sit at the felt's corners,
 * each rotated to point inward (POLISH §3 "felt outer frame").
 */
export function BoardCornerScroll({ rotation }: Props): React.ReactNode {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      style={{ transform: `rotate(${rotation}deg)` }}
      aria-hidden
    >
      <defs>
        <linearGradient id="brassCornerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--brass-hi)" />
          <stop offset="55%" stopColor="var(--brass)" />
          <stop offset="100%" stopColor="var(--brass-deep)" />
        </linearGradient>
      </defs>
      <path
        d="M2 2 L14 2 L14 4 L4 4 L4 14 L2 14 Z"
        fill="url(#brassCornerGrad)"
        opacity="0.95"
      />
      <path
        d="M6 6 L10 6 L10 7 L7 7 L7 10 L6 10 Z"
        fill="var(--brass-shadow)"
        opacity="0.6"
      />
      <circle cx="14" cy="14" r="1.4" fill="var(--brass-hi)" opacity="0.7" />
    </svg>
  );
}
