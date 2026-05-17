import Link from "next/link";
import { hasBackend } from "@/lib/backend/config";

export function DashboardPreview(): React.ReactNode {
  const backend = hasBackend();
  return (
    <section className="mx-auto flex w-full max-w-[640px] flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex flex-col gap-1">
        <h1
          className="text-engraved-light text-[var(--ink)]"
          style={{
            fontFamily: "var(--font-italic)",
            fontStyle: "italic",
            fontWeight: 600,
            fontSize: 30,
            lineHeight: 1.1,
            letterSpacing: "0.005em",
          }}
        >
          Your games
        </h1>
        <p className="type-micro-sm text-[var(--ink-faint)]">
          {backend
            ? "Multiplayer is configured."
            : "Multiplayer requires a backend — running in offline mode."}
        </p>
      </header>
      <div className="surface-walnut inset-brass-frame flex flex-col items-center gap-3 rounded-2xl px-5 py-10 text-center">
        <span className="type-micro text-[rgba(245,217,138,0.78)]">
          No active games
        </span>
        <p className="type-prompt-sm max-w-[260px] text-[var(--ink-dim)]">
          Sit down to a quiet round vs the in-house AI, Brass.
        </p>
        <Link
          href="/play/solo"
          className="surface-brass brass-lit-edge elevation-mid glow-warm type-action mt-2 rounded-full px-6 py-2.5 text-[#1a0f08] text-engraved"
        >
          Start solo
        </Link>
      </div>
    </section>
  );
}
