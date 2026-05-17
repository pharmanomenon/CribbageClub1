import Link from "next/link";
import { AppShell } from "@/ui/layout/AppShell";
import { hasBackend } from "@/lib/backend/config";

interface Props {
  params: Promise<{ gameId: string }>;
}

/**
 * Multiplayer route. In the offline-only pass this renders a notice when
 * !hasBackend(). The structure is in place so ServerTransport can be wired
 * up later without touching the route shape.
 */
export default async function MultiplayerPage({ params }: Props): Promise<React.ReactNode> {
  const { gameId } = await params;
  if (!hasBackend()) {
    return (
      <AppShell>
        <section className="mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
          <h1
            className="text-engraved-light text-[var(--ink)]"
            style={{
              fontFamily: "var(--font-italic)",
              fontStyle: "italic",
              fontWeight: 600,
              fontSize: 28,
              lineHeight: 1.15,
              letterSpacing: "0.005em",
            }}
          >
            Multiplayer requires a backend
          </h1>
          <p className="type-prompt-sm text-[var(--ink-dim)]">
            This deploy is in offline mode. The multiplayer route shape is in
            place but the backend env vars are not set.
          </p>
          <p className="type-micro-sm text-[var(--ink-faint)]">Game ID: {gameId}</p>
          <Link
            href="/play/solo"
            className="surface-brass brass-lit-edge elevation-mid glow-warm type-action mt-2 rounded-full px-6 py-2.5 text-[#1a0f08] text-engraved"
          >
            Play solo vs Brass
          </Link>
        </section>
      </AppShell>
    );
  }
  return (
    <AppShell>
      <section className="mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
        <h1
          className="text-engraved-light text-[var(--ink)]"
          style={{
            fontFamily: "var(--font-italic)",
            fontStyle: "italic",
            fontWeight: 600,
            fontSize: 30,
          }}
        >
          Coming soon
        </h1>
        <p className="type-prompt-sm text-[var(--ink-dim)]">
          Multiplayer ({gameId}) ships with the backend rollout.
        </p>
      </section>
    </AppShell>
  );
}
