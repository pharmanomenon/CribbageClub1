interface Props {
  label: string;
}

/**
 * Italic Playfair turn label flanked by brass-tinted arrow flourishes.
 * Lives at the TOP of the felt's flex column (above SurfaceLayout's grid).
 * Uses the .type-prompt utility so type is consistent across the app.
 */
export function SurfaceHeader({ label }: Props): React.ReactNode {
  return (
    <header className="relative flex h-11 shrink-0 items-center justify-center gap-3 px-4">
      <Flourish flipped />
      <h2 className="type-prompt text-engraved-light text-[var(--ink)]">
        {label}
      </h2>
      <Flourish />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-3 bottom-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(245,217,138,0.55) 10%, rgba(212,176,106,0.55) 50%, rgba(245,217,138,0.55) 90%, transparent 100%)",
          opacity: 0.45,
        }}
      />
    </header>
  );
}

function Flourish({ flipped = false }: { flipped?: boolean }): React.ReactNode {
  return (
    <svg
      width="32"
      height="10"
      viewBox="0 0 32 10"
      fill="none"
      aria-hidden
      style={{
        transform: flipped ? "scaleX(-1)" : undefined,
        filter: "drop-shadow(0 1px 0 rgba(0,0,0,0.55))",
      }}
    >
      <defs>
        <linearGradient id={`flourishGrad-${flipped ? "L" : "R"}`} x1="0" y1="0" x2="100%" y2="0">
          <stop offset="0%" stopColor="rgba(245,217,138,0)" />
          <stop offset="40%" stopColor="rgba(245,217,138,0.85)" />
          <stop offset="100%" stopColor="rgba(212,176,106,0.95)" />
        </linearGradient>
      </defs>
      <path
        d={`M0 5 L16 5 M16 5 L22 2 M16 5 L22 8 M24 5 L32 5`}
        stroke={`url(#flourishGrad-${flipped ? "L" : "R"})`}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}
