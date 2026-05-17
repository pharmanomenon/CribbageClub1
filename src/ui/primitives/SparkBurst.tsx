"use client";

import { useMemo } from "react";

interface Props {
  /** Number of sparks emitted. Default 12. */
  count?: number;
  /** Final radius the sparks travel to (px). Default 90. */
  radius?: number;
  /** Animation duration per spark (ms). Default 1300. */
  duration?: number;
  /** Spark diameter (px). Default 4. */
  size?: number;
  /** Spark colour. Default `var(--brass-hi)`. */
  color?: string;
  /** Optional deterministic seed so the same key produces the same
   *  constellation across re-renders. Otherwise randomised per mount. */
  seed?: number;
}

/**
 * Pure-CSS particle burst — 8 to 18 brass dots radiate outward from the
 * centre of the wrapping container. Each spark gets its own `--spark-x` and
 * `--spark-y` custom properties so a single keyframe (`spark-fly` in
 * globals.css) drives all directions.
 *
 * Rendered inside an `absolute inset-0` container — the parent must be
 * `relative`. Pointer-events disabled so the burst never traps taps.
 *
 * INV-4 / INV-8 safe: Math.random is used only inside `useMemo` at first
 * mount on the client. SparkBurst only appears inside client-only gated
 * conditions (overlays / explosive moments), so no SSR / hydration concern.
 * Pure CSS animation per spark — no motion library, no positional JS.
 */
export function SparkBurst({
  count = 12,
  radius = 90,
  duration = 1300,
  size = 4,
  color,
  seed,
}: Props): React.ReactNode {
  const sparks = useMemo(() => {
    // Tiny seeded PRNG so the same `seed` produces the same constellation.
    let s = seed ?? Math.floor(Math.random() * 1_000_000);
    const rand = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    return Array.from({ length: count }, (_, i) => {
      const baseAngle = (i / count) * Math.PI * 2;
      const jitter = (rand() - 0.5) * 0.4;
      const angle = baseAngle + jitter;
      const r = radius * (0.7 + rand() * 0.5);
      return {
        x: Math.cos(angle) * r,
        y: Math.sin(angle) * r,
        delay: Math.floor(rand() * 90),
      };
    });
  }, [count, radius, seed]);

  const fill = color ?? "var(--brass-hi)";

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {sparks.map((s, i) => (
        <span
          key={i}
          className="animate-spark-fly absolute left-1/2 top-1/2 rounded-full"
          style={{
            width: size,
            height: size,
            background: fill,
            boxShadow: `0 0 ${size * 2.5}px ${fill}`,
            ["--spark-x" as string]: `${s.x}px`,
            ["--spark-y" as string]: `${s.y}px`,
            animationDuration: `${duration}ms`,
            animationDelay: `${s.delay}ms`,
          }}
        />
      ))}
    </div>
  );
}
