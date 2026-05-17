import Link from "next/link";
import { hasBackend } from "@/lib/backend/config";

export function SignInPlaceholder(): React.ReactNode {
  const backend = hasBackend();
  return (
    <section className="mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
      <h1
        className="text-engraved-light text-[var(--ink)]"
        style={{
          fontFamily: "var(--font-italic)",
          fontStyle: "italic",
          fontWeight: 600,
          fontSize: 30,
          letterSpacing: "0.005em",
        }}
      >
        Sign in
      </h1>
      {backend ? (
        <p className="text-sm text-[var(--ink-dim)]">
          Magic-link sign-in arrives with the multiplayer rollout. In the
          meantime, the engine and the solo game are fully playable.
        </p>
      ) : (
        <p className="text-sm text-[var(--ink-dim)]">
          The backend isn&apos;t configured for this deploy. Add
          <code className="mx-1 rounded bg-black/30 px-1.5 py-0.5 text-[var(--ink)]">NEXT_PUBLIC_BACKEND_URL</code>
          and
          <code className="mx-1 rounded bg-black/30 px-1.5 py-0.5 text-[var(--ink)]">NEXT_PUBLIC_BACKEND_ANON_KEY</code>
          to enable multiplayer.
        </p>
      )}
      <Link
        href="/play/solo"
        className="surface-brass brass-lit-edge elevation-mid glow-warm type-action mt-2 rounded-full px-6 py-2.5 text-[#1a0f08] text-engraved"
      >
        Play offline
      </Link>
    </section>
  );
}
