"use client";

import { useGameStore } from "@/state/useGameStore";
import { usePreferences } from "@/state/usePreferences";
import { getFeltById } from "@/lib/board/skins";
import { selectTurnLabel } from "@/state/selectors";
import { CribbageBoard } from "./board/CribbageBoard";
import { BoardCornerScroll } from "@/ui/primitives/BoardCornerScroll";
import { SurfaceHeader } from "@/ui/primitives/SurfaceHeader";
import { HeaderStrip } from "./HeaderStrip";
import { pickSurface } from "./surfaces/pickSurface";
import { HistoryDrawer } from "./history/HistoryDrawer";

/**
 * The thin composer. Now wraps the board + felt inside a SINGLE unified
 * walnut plate so the whole composition reads as one handcrafted object.
 *
 *   ┌── walnut plate (rounded, brass-inlaid, drop-shadowed) ─────┐
 *   │  HeaderStrip (phase chip + meta)                            │
 *   │  ── score rails row                                         │
 *   │  ── peg-track well (recessed into the wood)                 │
 *   │  ── inset felt well (smaller, brass-rimmed)                 │
 *   │      SurfaceHeader / Stage / Hand / Action grid             │
 *   └──────────────────────────────────────────────────────────────┘
 *
 * The plate's max width and the felt well's reduced max-h together restore
 * wood-vs-felt balance: green no longer dominates.
 *
 * Does NOT own derived state. Does NOT prop-drill a controller (INV-6).
 */
export function GameStage(): React.ReactNode {
  const status = useGameStore((s) => s.status);
  const view = useGameStore((s) => s.view);
  const opponentName = useGameStore((s) => s.opponentName);
  const feltId = usePreferences((s) => s.feltSkinId);

  if (status === "loading" || status === "idle" || !view) {
    return <LoadingTabletop />;
  }
  if (status === "error") {
    return <ErrorTabletop />;
  }

  const Surface = pickSurface(view.phase);
  const turnLabel = selectTurnLabel(view, opponentName);
  const felt = getFeltById(feltId);
  const feltBackground = [
    // Overhead lit-from-above spot (same warmth as procedural .surface-felt).
    "radial-gradient(ellipse 50% 40% at 50% 25%, rgba(255, 240, 200, 0.12), transparent 70%)",
    // Brass-tint warmth.
    "radial-gradient(ellipse 60% 50% at 50% 30%, rgba(245, 217, 138, 0.08), transparent 70%)",
    // Bottom shadow of the well.
    "radial-gradient(ellipse 80% 60% at 50% 110%, rgba(0,0,0,0.5), transparent 70%)",
    // Photographic felt texture, cover-fit, centered.
    `url("${felt.texture.src}") center / cover no-repeat`,
    // Base color gradient backstop (paints under the photo).
    `linear-gradient(180deg, ${felt.felt.topHex}, ${felt.felt.midHex}, ${felt.felt.bottomHex})`,
  ].join(", ");

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col px-3 pb-3 pt-2">
      {/* The unified walnut plate — single carved object. Uses the
          photographic `.surface-walnut-frame` variant scoped here only;
          other walnut surfaces (overlays, dashboard, plaques) stay on
          the procedural `.surface-walnut`. */}
      <section
        className="surface-walnut-frame inset-brass-frame relative flex flex-1 flex-col gap-3 rounded-3xl p-3"
        aria-label="Cribbage table"
      >
        {/* Plate corner scrolls. */}
        <div className="pointer-events-none absolute left-3 top-3 z-10">
          <BoardCornerScroll rotation={0} />
        </div>
        <div className="pointer-events-none absolute right-3 top-3 z-10">
          <BoardCornerScroll rotation={90} />
        </div>
        <div className="pointer-events-none absolute right-3 bottom-3 z-10">
          <BoardCornerScroll rotation={180} />
        </div>
        <div className="pointer-events-none absolute left-3 bottom-3 z-10">
          <BoardCornerScroll rotation={270} />
        </div>

        <HeaderStrip
          phase={view.phase}
          handIndex={view.handIndex}
          opponentName={opponentName}
        />

        <CribbageBoard
          viewerSeat={view.viewerSeat}
          dealer={view.dealer}
          turn={view.turn}
          scores={view.scores}
          previousScores={view.previousScores}
          opponentName={opponentName}
        />

        {/* The inset felt well — smaller than before so wood frames it on
            all sides. Carries SurfaceHeader at the top and the Surface grid
            below (INV-11 / INV-14). Background is composed from the active
            felt skin (usePreferences) so the play-area felt swaps with the
            user's selection from Settings → Felt. */}
        <div
          className="inset-felt-well relative flex flex-1 flex-col overflow-hidden rounded-2xl"
          style={{
            background: feltBackground,
            minHeight: 360,
            maxHeight: "min(520px, calc(100dvh - 340px))",
          }}
          aria-label="Play surface"
        >
          <SurfaceHeader label={turnLabel} />
          <div className="flex min-h-0 flex-1 flex-col">
            <Surface />
          </div>
        </div>

        {/* Bottom drawer for the Recent Plays narration log. Lives inside
            the walnut plate (NOT inside the felt — INV-11). Overlays the
            felt's bottom-center when expanded; centred handle does not
            cover the right-aligned Action button. */}
        <HistoryDrawer />
      </section>
    </div>
  );
}

function LoadingTabletop(): React.ReactNode {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 items-center justify-center px-3 pb-3 pt-2">
      <div
        className="surface-walnut inset-brass-frame flex h-72 w-full items-center justify-center rounded-3xl text-base italic text-[var(--ink-dim)]"
        style={{ fontFamily: "var(--font-italic)" }}
      >
        Setting the table…
      </div>
    </div>
  );
}

function ErrorTabletop(): React.ReactNode {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 items-center justify-center px-3 pb-3 pt-2">
      <div className="surface-walnut inset-brass-frame flex h-72 w-full items-center justify-center rounded-3xl text-sm text-[var(--ink-dim)]">
        Couldn&apos;t open the game.
      </div>
    </div>
  );
}
