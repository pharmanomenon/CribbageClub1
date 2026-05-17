"use client";

import type { Seat } from "@/engine/types";
import { BoardChannel } from "./BoardChannel";
import { BoardOrnaments } from "./BoardOrnaments";
import { BoardPegs } from "./BoardPegs";
import { ScoreRail } from "./ScoreRail";
import { BOARD_H, BOARD_W } from "@/lib/board/geometry";
import { usePreferences } from "@/state/usePreferences";
import { getSkinById } from "@/lib/board/skins";

interface Props {
  viewerSeat: Seat;
  dealer: Seat;
  turn: Seat;
  scores: Record<Seat, number>;
  previousScores: Record<Seat, number>;
  opponentName: string;
}

/**
 * The cribbage board — score rails + inset peg-track well.
 *
 * The well is composed in three stacked layers (base gradient, optional
 * texture, optional lighting) sourced from the active BoardSkin in
 * `usePreferences`. The surrounding walnut plate from GameStage is
 * unaffected by the skin choice.
 */
export function CribbageBoard({
  viewerSeat,
  dealer,
  turn,
  scores,
  previousScores,
  opponentName,
}: Props): React.ReactNode {
  const opp: Seat = viewerSeat === "player_one" ? "player_two" : "player_one";
  const skinId = usePreferences((s) => s.boardSkinId);
  const skin = getSkinById(skinId);
  return (
    <section className="flex w-full flex-col gap-2" aria-label="Cribbage board">
      {/* Score rails — brass nameplates on a walnut ledge. Grid (not flex)
          so both rails render at exactly equal widths regardless of name
          length or crown presence — the brass frames stay a matched pair. */}
      <div className="grid grid-cols-2 gap-2">
        <ScoreRail
          seat={opp}
          isViewer={false}
          isDealer={dealer === opp}
          isTurn={turn === opp}
          score={scores[opp]}
          name={opponentName}
        />
        <ScoreRail
          seat={viewerSeat}
          isViewer
          isDealer={dealer === viewerSeat}
          isTurn={turn === viewerSeat}
          score={scores[viewerSeat]}
          name="You"
        />
      </div>

      {/* Peg-track well — base gradient + optional texture + optional
          lighting, all clipped to the rounded rect. The .inset-felt-well
          shadow recipe still sells the "machined into wood" feel. */}
      <div
        className="inset-felt-well relative w-full overflow-hidden rounded-xl"
        style={{
          background: `linear-gradient(180deg, ${skin.well.topHex} 0%, ${skin.well.midHex} 55%, ${skin.well.bottomHex} 100%)`,
          paddingBottom: `${(BOARD_H / BOARD_W) * 100}%`,
        }}
      >
        {skin.texture ? (
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${skin.texture.src})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              mixBlendMode: skin.texture.blendMode ?? "multiply",
              opacity: skin.texture.opacity ?? 1,
            }}
          />
        ) : null}
        {skin.lighting ? (
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at 30% 0%, ${skin.lighting.highlightHex} 0%, transparent 60%), radial-gradient(ellipse at 70% 100%, ${skin.lighting.shadowHex} 0%, transparent 65%)`,
              mixBlendMode: "soft-light",
            }}
          />
        ) : null}
        <svg
          viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Cribbage peg track"
        >
          <BoardOrnaments />
          <BoardChannel laneTints={skin.laneTints} />
          <BoardPegs viewerSeat={viewerSeat} scores={scores} previousScores={previousScores} />
        </svg>
      </div>
    </section>
  );
}
