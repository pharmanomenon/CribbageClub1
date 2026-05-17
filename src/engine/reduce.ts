import type {
  CardId,
  GameEvent,
  GameState,
  Move,
  Reduction,
  Seat,
} from "./types";
import { otherSeat, SEATS } from "./types";
import { cardFromId, cardValue } from "./deck";
import { hashSeed, makeRng, shuffleDeck } from "./rng";
import { scoreHisHeels, scoreShow } from "./scoring";
import { advancePegging, peggingScoreForPlay } from "./pegging";
import { bumpScore } from "./applyScore";
import { assertInvariants } from "./invariants";

const IS_DEV = process.env.NODE_ENV !== "production";

export interface CreateGameOpts {
  seed: number;
  dealer: Seat;
}

export function createGame(opts: CreateGameOpts): GameState {
  const dealer = opts.dealer;
  const deck = shuffleDeck(opts.seed, 0);
  const handOne = deck.slice(0, 6);
  const handTwo = deck.slice(6, 12);
  // dealer gets handOne or handTwo deterministically; convention: pone (non-dealer)
  // dealt first, dealer dealt second.
  const pone = otherSeat(dealer);
  const hands: Record<Seat, CardId[]> = {
    player_one: [],
    player_two: [],
  };
  hands[pone] = handOne;
  hands[dealer] = handTwo;

  return {
    rngSeed: opts.seed,
    handIndex: 0,
    dealer,
    turn: dealer, // discard turn is implicit (both must discard); use dealer as placeholder
    phase: "discard",
    hands,
    keep: { player_one: [], player_two: [] },
    crib: [],
    starter: null,
    pegging: { pile: [], runningTotal: 0, lastToPlay: null },
    scores: { player_one: 0, player_two: 0 },
    previousScores: { player_one: 0, player_two: 0 },
    scoredShow: { pone: false, dealer: false, crib: false },
    winner: null,
  };
}

export function reduce(state: GameState, move: Move): Reduction {
  let result: Reduction;
  switch (move.type) {
    case "discard":
      result = doDiscard(state, move);
      break;
    case "cut":
      result = doCut(state, move);
      break;
    case "play":
      result = doPlay(state, move);
      break;
    case "say_go":
      result = doSayGo(state, move);
      break;
    case "count":
      result = doCount(state, move);
      break;
    case "deal_next":
      result = doDealNext(state);
      break;
  }
  if (IS_DEV && result.ok) {
    try {
      assertInvariants(result.state);
    } catch (e) {
      throw new Error(
        `Invariant violation after move ${move.type}: ${(e as Error).message}`,
      );
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Move handlers
// ---------------------------------------------------------------------------

function doDiscard(
  state: GameState,
  move: { type: "discard"; seat: Seat; cards: [CardId, CardId] },
): Reduction {
  if (state.phase !== "discard") return { ok: false, reason: "wrong_phase" };
  const seat = move.seat;
  const [a, b] = move.cards;
  if (a === b) return { ok: false, reason: "duplicate_cards" };
  if (state.keep[seat].length > 0) return { ok: false, reason: "already_counted" };
  const hand = state.hands[seat];
  if (!hand.includes(a) || !hand.includes(b)) {
    return { ok: false, reason: "card_not_in_hand" };
  }
  const keep = hand.filter((id) => id !== a && id !== b);
  if (keep.length !== 4) return { ok: false, reason: "illegal_move" };

  const newKeep = {
    player_one: state.keep.player_one,
    player_two: state.keep.player_two,
  };
  newKeep[seat] = keep;

  const newHands = {
    player_one: state.hands.player_one,
    player_two: state.hands.player_two,
  };
  newHands[seat] = keep;

  const newCrib = [...state.crib, a, b];

  let next: GameState = {
    ...state,
    hands: newHands,
    keep: newKeep,
    crib: newCrib,
  };

  const events: GameEvent[] = [{ type: "discard", seat }];

  // When both have discarded, transition to cut phase. The non-dealer cuts.
  if (next.crib.length === 4) {
    next = {
      ...next,
      phase: "cut",
      turn: otherSeat(next.dealer),
    };
  }
  return { ok: true, state: next, events };
}

function doCut(
  state: GameState,
  move: { type: "cut"; seat: Seat },
): Reduction {
  if (state.phase !== "cut") return { ok: false, reason: "wrong_phase" };
  if (move.seat !== otherSeat(state.dealer)) {
    return { ok: false, reason: "wrong_seat" };
  }

  // Determine starter from remaining-deck pick. Deterministic: derive from
  // (rngSeed, handIndex) so replay reproduces exactly.
  const deck = shuffleDeck(state.rngSeed, state.handIndex);
  const visible = new Set<CardId>();
  for (const seat of SEATS) {
    for (const id of state.hands[seat]) visible.add(id);
  }
  for (const id of state.crib) visible.add(id);
  const undealt = deck.filter((id) => !visible.has(id));

  // Pick an index from a sub-stream derived from hashSeed.
  const rng = makeRng(hashSeed(state.rngSeed, state.handIndex * 7 + 3));
  const starter = undealt[Math.floor(rng() * undealt.length)]!;

  const events: GameEvent[] = [];
  let next: GameState = { ...state, starter };

  // His heels — Jack starter scores 2 for dealer.
  const heels = scoreHisHeels(starter);
  events.push({ type: "cut", card: starter, nobs: heels > 0 });
  if (heels > 0) {
    const out = bumpScore(next, next.dealer, heels);
    next = out.state;
    if (next.winner) {
      events.push({ type: "win", seat: next.winner, skunked: isSkunked(next) });
      return { ok: true, state: { ...next, phase: "complete" }, events };
    }
  }

  // Advance to pegging — pone leads.
  next = { ...next, phase: "pegging", turn: otherSeat(next.dealer) };
  const advanced = advancePegging(next);
  return {
    ok: true,
    state: advanced.state,
    events: [...events, ...advanced.events],
  };
}

function doPlay(
  state: GameState,
  move: { type: "play"; seat: Seat; card: CardId },
): Reduction {
  if (state.phase !== "pegging") return { ok: false, reason: "wrong_phase" };
  if (move.seat !== state.turn) return { ok: false, reason: "wrong_seat" };
  const hand = state.hands[move.seat];
  if (!hand.includes(move.card)) return { ok: false, reason: "card_not_in_hand" };
  const value = cardValue(move.card);
  const after = state.pegging.runningTotal + value;
  if (after > 31) return { ok: false, reason: "card_exceeds_31" };

  // If the seat had any other legal play, that's fine — we don't force a
  // specific choice. But say_go rules require the seat to play when they can,
  // and the engine auto-advances past a seat with no legal play, so reaching
  // here means the play is legal.
  const newHand = hand.filter((id) => id !== move.card);
  const newHands = {
    player_one: state.hands.player_one,
    player_two: state.hands.player_two,
  };
  newHands[move.seat] = newHand;

  const newPile = [...state.pegging.pile, { seat: move.seat, card: move.card }];
  const score = peggingScoreForPlay(state.pegging.pile, move.card, after);

  let next: GameState = {
    ...state,
    hands: newHands,
    pegging: {
      pile: newPile,
      runningTotal: after,
      lastToPlay: move.seat,
    },
    turn: otherSeat(move.seat),
  };

  if (score.total > 0) {
    const out = bumpScore(next, move.seat, score.total);
    next = out.state;
    if (next.winner) {
      const events: GameEvent[] = [
        {
          type: "play",
          seat: move.seat,
          card: move.card,
          runningTotal: after,
          score,
        },
        { type: "win", seat: next.winner, skunked: isSkunked(next) },
      ];
      return { ok: true, state: { ...next, phase: "complete" }, events };
    }
  }

  const events: GameEvent[] = [
    {
      type: "play",
      seat: move.seat,
      card: move.card,
      runningTotal: after,
      score,
    },
  ];

  const advanced = advancePegging(next);
  return {
    ok: true,
    state: advanced.state,
    events: [...events, ...advanced.events],
  };
}

function doSayGo(
  state: GameState,
  move: { type: "say_go"; seat: Seat },
): Reduction {
  // Ceremony only — engine auto-advances past a seat with no legal play.
  // Per CLAUDE.md INV-3: deleting say_go must never change a score or winner.
  if (state.phase !== "pegging") return { ok: false, reason: "wrong_phase" };
  return {
    ok: true,
    state,
    events: [{ type: "go", seat: move.seat }],
  };
}

function doCount(
  state: GameState,
  move: { type: "count"; seat: Seat },
): Reduction {
  const starter = state.starter;
  if (starter === null) return { ok: false, reason: "wrong_phase" };

  if (state.phase === "show_pone") {
    const seat = otherSeat(state.dealer);
    if (move.seat !== seat) return { ok: false, reason: "wrong_seat" };
    if (state.scoredShow.pone) return { ok: false, reason: "already_counted" };
    const result = scoreShow(state.keep[seat], starter, { isCrib: false });
    let next: GameState = {
      ...state,
      scoredShow: { ...state.scoredShow, pone: true },
    };
    if (result.total > 0) {
      const out = bumpScore(next, seat, result.total);
      next = out.state;
    }
    const events: GameEvent[] = [
      { type: "show", which: "pone", seat, result },
    ];
    if (next.winner) {
      events.push({ type: "win", seat: next.winner, skunked: isSkunked(next) });
      return { ok: true, state: { ...next, phase: "complete" }, events };
    }
    return { ok: true, state: { ...next, phase: "show_dealer" }, events };
  }

  if (state.phase === "show_dealer") {
    const seat = state.dealer;
    if (move.seat !== seat) return { ok: false, reason: "wrong_seat" };
    if (state.scoredShow.dealer) return { ok: false, reason: "already_counted" };
    const result = scoreShow(state.keep[seat], starter, { isCrib: false });
    let next: GameState = {
      ...state,
      scoredShow: { ...state.scoredShow, dealer: true },
    };
    if (result.total > 0) {
      const out = bumpScore(next, seat, result.total);
      next = out.state;
    }
    const events: GameEvent[] = [
      { type: "show", which: "dealer", seat, result },
    ];
    if (next.winner) {
      events.push({ type: "win", seat: next.winner, skunked: isSkunked(next) });
      return { ok: true, state: { ...next, phase: "complete" }, events };
    }
    return { ok: true, state: { ...next, phase: "show_crib" }, events };
  }

  if (state.phase === "show_crib") {
    const seat = state.dealer;
    if (move.seat !== seat) return { ok: false, reason: "wrong_seat" };
    if (state.scoredShow.crib) return { ok: false, reason: "already_counted" };
    const result = scoreShow(state.crib as [CardId, CardId, CardId, CardId], starter, {
      isCrib: true,
    });
    let next: GameState = {
      ...state,
      scoredShow: { ...state.scoredShow, crib: true },
    };
    if (result.total > 0) {
      const out = bumpScore(next, seat, result.total);
      next = out.state;
    }
    const events: GameEvent[] = [
      { type: "show", which: "crib", seat, result },
    ];
    if (next.winner) {
      events.push({ type: "win", seat: next.winner, skunked: isSkunked(next) });
      return { ok: true, state: { ...next, phase: "complete" }, events };
    }
    // After crib is counted, the dealer may start the next hand.
    return { ok: true, state: next, events };
  }

  return { ok: false, reason: "wrong_phase" };
}

function doDealNext(state: GameState): Reduction {
  if (state.phase !== "show_crib") return { ok: false, reason: "wrong_phase" };
  if (!state.scoredShow.crib) return { ok: false, reason: "wrong_phase" };

  const nextDealer = otherSeat(state.dealer);
  const nextHandIndex = state.handIndex + 1;
  const deck = shuffleDeck(state.rngSeed, nextHandIndex);
  const pone = otherSeat(nextDealer);
  const hands: Record<Seat, CardId[]> = {
    player_one: [],
    player_two: [],
  };
  hands[pone] = deck.slice(0, 6);
  hands[nextDealer] = deck.slice(6, 12);

  const next: GameState = {
    rngSeed: state.rngSeed,
    handIndex: nextHandIndex,
    dealer: nextDealer,
    turn: nextDealer,
    phase: "discard",
    hands,
    keep: { player_one: [], player_two: [] },
    crib: [],
    starter: null,
    pegging: { pile: [], runningTotal: 0, lastToPlay: null },
    scores: { ...state.scores },
    previousScores: { ...state.previousScores },
    scoredShow: { pone: false, dealer: false, crib: false },
    winner: null,
  };
  return { ok: true, state: next, events: [{ type: "deal", handIndex: nextHandIndex }] };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isSkunked(state: GameState): boolean {
  if (!state.winner) return false;
  return state.scores[otherSeat(state.winner)] < 91;
}

// ---------------------------------------------------------------------------
// replay — fold a recorded move list through a fresh createGame.
// ---------------------------------------------------------------------------

export function replay(opts: {
  seed: number;
  dealer: Seat;
  moves: readonly Move[];
}): GameState {
  let state = createGame({ seed: opts.seed, dealer: opts.dealer });
  for (const move of opts.moves) {
    const out = reduce(state, move);
    if (!out.ok) {
      throw new Error(`replay rejected ${move.type}: ${out.reason}`);
    }
    state = out.state;
  }
  return state;
}
