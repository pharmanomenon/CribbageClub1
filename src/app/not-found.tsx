import Link from "next/link";
import { AppShell } from "@/ui/layout/AppShell";

export default function NotFound(): React.ReactNode {
  return (
    <AppShell>
      <section className="mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
        <h1
          className="text-engraved-light text-[var(--ink)]"
          style={{
            fontFamily: "var(--font-italic)",
            fontStyle: "italic",
            fontWeight: 600,
            fontSize: 38,
            letterSpacing: "0.005em",
          }}
        >
          Off the board
        </h1>
        <p className="type-prompt-sm text-[var(--ink-dim)]">
          That page isn&apos;t laid out on the table.
        </p>
        <Link
          href="/"
          className="surface-brass brass-lit-edge elevation-mid glow-warm type-action mt-2 rounded-full px-6 py-2.5 text-[#1a0f08] text-engraved"
        >
          Back to start
        </Link>
      </section>
    </AppShell>
  );
}
