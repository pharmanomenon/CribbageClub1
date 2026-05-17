import Link from "next/link";
import { WordMark } from "@/ui/brand/WordMark";
import { SettingsButton } from "@/ui/primitives/SettingsButton";
import { hasBackend } from "@/lib/backend/config";
import { PreferencesHydrator } from "@/state/PreferencesHydrator";

interface Props {
  children: React.ReactNode;
}

export function AppShell({ children }: Props): React.ReactNode {
  const backend = hasBackend();
  return (
    <div className="relative z-10 flex min-h-dvh flex-col">
      <PreferencesHydrator />
      <nav className="flex shrink-0 items-center justify-between gap-3 px-4 pt-3 pb-2">
        <Link href="/" aria-label="Home" className="inline-flex">
          <WordMark size="sm" />
        </Link>
        <div className="flex items-center gap-3">
          {/* Segmented tarnished-brass mode pill: visually distinct from the
              brighter brass on the in-game PhaseChip and SettingsButton so
              the nav controls read as their own surface, not as a phase chip. */}
          <div
            className="surface-brass-dark inset-brass-edge flex items-center rounded-full"
            role="group"
            aria-label="Mode"
          >
            <Link
              href="/play/solo"
              className="type-micro-sm text-engraved-light px-3 py-1.5 text-[var(--ink)] transition-[filter] hover:brightness-110"
            >
              Solo
            </Link>
            {/* Thin engraved separator: dark stroke + 1px brass highlight. */}
            <span
              aria-hidden
              className="h-3 w-px"
              style={{
                background: "rgba(0,0,0,0.45)",
                boxShadow: "1px 0 0 rgba(245,217,138,0.18)",
              }}
            />
            {backend ? (
              <Link
                href="/sign-in"
                className="type-micro-sm text-engraved-light px-3 py-1.5 text-[var(--ink)] transition-[filter] hover:brightness-110"
              >
                Sign in
              </Link>
            ) : (
              <span
                title="Backend not configured"
                className="type-micro-sm text-engraved-light px-3 py-1.5 text-[var(--ink)] opacity-60"
              >
                Offline
              </span>
            )}
          </div>
          <SettingsButton />
        </div>
      </nav>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
