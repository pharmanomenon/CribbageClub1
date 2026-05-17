import Link from "next/link";
import { WordMark } from "@/ui/brand/WordMark";
import { LaurelBadge } from "@/ui/primitives/LaurelBadge";

export function LandingHero(): React.ReactNode {
  return (
    <section className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center justify-center gap-6 px-6 py-10 text-center">
      <WordMark size="lg" />
      <LaurelBadge size="md">
        <span className="type-prompt text-engraved-light text-[var(--ink-dim)]">
          Play more. Connect deeper.
        </span>
      </LaurelBadge>
      <p className="max-w-[360px] text-sm leading-relaxed text-[var(--ink-dim)]">
        A handcrafted luxury cribbage set digitally brought to life — for
        playing one slow, satisfying hand at a time with the people you like.
      </p>
      <div className="flex flex-col items-center gap-3">
        <Link
          href="/play/solo"
          className="surface-brass brass-lit-edge elevation-mid glow-warm type-action rounded-full px-7 py-3 text-[#1a0f08] text-engraved transition-transform active:scale-95"
        >
          Play solo vs Brass
        </Link>
        <Link
          href="/dashboard"
          className="type-micro-sm text-[var(--ink-faint)] hover:text-[var(--ink-dim)]"
        >
          Open dashboard
        </Link>
      </div>
    </section>
  );
}
