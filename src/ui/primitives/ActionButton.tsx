interface Props {
  label: string;
  enabled: boolean;
  onClick?: () => void;
  idleHint?: boolean;
}

/**
 * The right-slot action button used by every surface. Machined-brass plaque
 * with directional gradient, top-edge reflection, deep bevel, and a warm
 * glow halo when active. Disabled state desaturates and drops the halo.
 */
export function ActionButton({
  label,
  enabled,
  onClick,
  idleHint = false,
}: Props): React.ReactNode {
  return (
    <button
      type="button"
      disabled={!enabled}
      onClick={enabled ? onClick : undefined}
      data-idle-hint={enabled && idleHint ? "true" : undefined}
      className={`${enabled ? "surface-brass brass-lit-edge" : "surface-brass-dark"} type-action relative rounded-full px-7 py-2.5 text-[#1a0f08] text-engraved transition-all duration-200 ${
        enabled
          ? "elevation-mid glow-warm hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
          : "opacity-55"
      }`}
      style={{
        filter: enabled ? undefined : "grayscale(0.35) brightness(0.85)",
      }}
    >
      {/* Reflection band — subtle bright sheen at ~30% from top. */}
      {enabled ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-1 top-1 h-3 rounded-full"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.30) 0%, transparent 100%)",
            mixBlendMode: "overlay",
          }}
        />
      ) : null}
      <span className="relative">{label}</span>
    </button>
  );
}
