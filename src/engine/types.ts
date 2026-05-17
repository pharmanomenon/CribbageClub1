// Pure engine types. No framework imports. No IO. No DOM. (CLAUDE.md INV-1)

export type Seat = "player_one" | "player_two";

export type Suit = "C" | "D" | "H" | "S";
export type Rank =
  | "A" | "2" | "3" | "4" | "5"
  | "6" | "7" | "8" | "9" | "T"
  | "J" | "Q" | "K";

export type CardId = number; // 0..51

export interface Card {
  id: CardId;
  rank: Rank;
  suit: Suit;
  /** Cribbage face value (A=1, J/Q/K=10, otherwise face). */
  value: number;
  /** Rank index 1..13 (A=1, J=11, Q=12, K=13). Used for runs/pairs. */
  rankIndex: number;
}

export type Phase =
  | "discard"
  | "cut"
  | "pegging"
  | "show_pone"
  | "show_dealer"
  | "show_crib"
  | "complete";

export interface PeggingPlay {
  seat: Seat;
  card: CardId;
}

export interface PeggingState {
  pile: PeggingPlay[];
  runningTotal: number;
  lastToPlay: Seat | null;
}

export type Scores = Record<Seat, number>;

export interface GameState {
  rngSeed: number;
  handIndex: number;
  dealer: Seat;
  turn: Seat;
  phase: Phase;
  hands: Record<Seat, CardId[]>;        // 6 then 4 after discard
  keep: Record<Seat, CardId[]>;         // 4-card keep set; cleared on deal_next
  crib: CardId[];                       // grows to 4 in discard phase
  starter: CardId | null;
  pegging: PeggingState;
  scores: Scores;
  previousScores: Scores;               // INV-15
  scoredShow: Record<"pone" | "dealer" | "crib", boolean>;
  winner: Seat | null;
}

export type Move =
  | { type: "discard"; seat: Seat; cards: [CardId, CardId] }
  | { type: "cut"; seat: Seat }
  | { type: "play"; seat: Seat; card: CardId }
  | { type: "say_go"; seat: Seat }
  | { type: "count"; seat: Seat }
  | { type: "deal_next" };

export type RejectReason =
  | "wrong_phase"
  | "wrong_seat"
  | "illegal_move"
  | "illegal_card"
  | "card_not_in_hand"
  | "card_exceeds_31"
  | "must_play_if_possible"
  | "already_counted"
  | "no_winner"
  | "duplicate_cards";

export type ScoringComponent =
  | { kind: "fifteen"; points: number }
  | { kind: "pair"; points: number }
  | { kind: "pair_royal"; points: number }
  | { kind: "double_pair_royal"; points: number }
  | { kind: "run"; length: number; multiplicity: number; points: number }
  | { kind: "flush"; length: number; points: number }
  | { kind: "nobs"; points: number };

export interface ScoringResult {
  total: number;
  components: ScoringComponent[];
}

export type PeggingScoreKind =
  | "fifteen"
  | "thirty_one"
  | "pair"
  | "pair_royal"
  | "double_pair_royal"
  | "run"
  | "last_card"
  | "go";

export interface PeggingScore {
  total: number;
  components: { kind: PeggingScoreKind; points: number; length?: number }[];
}

export type GameEvent =
  | { type: "deal"; handIndex: number }
  | { type: "discard"; seat: Seat }
  | { type: "cut"; card: CardId; nobs: boolean }
  | { type: "play"; seat: Seat; card: CardId; runningTotal: number; score: PeggingScore }
  | { type: "go"; seat: Seat }
  | { type: "sub_pile_complete"; lastPlayer: Seat | null; lastCardPoints: number }
  | { type: "show"; which: "pone" | "dealer" | "crib"; seat: Seat; result: ScoringResult }
  | { type: "win"; seat: Seat; skunked: boolean };

export type Reduction =
  | { ok: true; state: GameState; events: GameEvent[] }
  | { ok: false; reason: RejectReason };

export const SEATS: readonly Seat[] = ["player_one", "player_two"] as const;

export function otherSeat(seat: Seat): Seat {
  return seat === "player_one" ? "player_two" : "player_one";
}
