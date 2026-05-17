import type { Seat } from "@/engine/types";
import { Peg } from "./Peg";

interface Props {
  viewerSeat: Seat;
  scores: Record<Seat, number>;
  previousScores: Record<Seat, number>;
}

/**
 * The four pegs (back + front per seat). The ONLY board part that takes
 * scores. Front peg at `scores[seat]`; back peg at `previousScores[seat]`.
 * Back peg "leapfrogs" the front on every score change via the CSS
 * transition on each Peg.
 */
export function BoardPegs({ viewerSeat, scores, previousScores }: Props): React.ReactNode {
  const opp: Seat = viewerSeat === "player_one" ? "player_two" : "player_one";
  return (
    <g>
      {/* Opponent: lane 0 (upper, red) */}
      <Peg score={previousScores[opp]} lane={0} variant="opponentTrail" />
      <Peg score={scores[opp]} lane={0} variant="opponent" />
      {/* Viewer: lane 1 (lower, blue) */}
      <Peg score={previousScores[viewerSeat]} lane={1} variant="viewerTrail" />
      <Peg score={scores[viewerSeat]} lane={1} variant="viewer" />
    </g>
  );
}
