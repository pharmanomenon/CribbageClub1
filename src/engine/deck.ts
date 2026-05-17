import type { Card, CardId, Rank, Suit } from "./types";

export const SUITS: readonly Suit[] = ["C", "D", "H", "S"] as const;
export const RANKS: readonly Rank[] = [
  "A", "2", "3", "4", "5", "6", "7", "8", "9", "T", "J", "Q", "K",
] as const;

function rankIndex(rank: Rank): number {
  return RANKS.indexOf(rank) + 1;
}

function rankValue(rank: Rank): number {
  switch (rank) {
    case "A": return 1;
    case "2": return 2;
    case "3": return 3;
    case "4": return 4;
    case "5": return 5;
    case "6": return 6;
    case "7": return 7;
    case "8": return 8;
    case "9": return 9;
    case "T":
    case "J":
    case "Q":
    case "K": return 10;
  }
}

// Card IDs are 0..51, encoded as rankIndex * 4 + suitIndex.
// id 0 = Ace of Clubs, id 51 = King of Spades.
const CARDS: readonly Card[] = (() => {
  const list: Card[] = [];
  for (let r = 0; r < RANKS.length; r++) {
    for (let s = 0; s < SUITS.length; s++) {
      const rank = RANKS[r]!;
      const suit = SUITS[s]!;
      list.push({
        id: r * 4 + s,
        rank,
        suit,
        value: rankValue(rank),
        rankIndex: rankIndex(rank),
      });
    }
  }
  return list;
})();

export function cardFromId(id: CardId): Card {
  const card = CARDS[id];
  if (!card) {
    throw new Error(`Invalid card id: ${id}`);
  }
  return card;
}

export function cardValue(id: CardId): number {
  return cardFromId(id).value;
}

export function cardRank(id: CardId): Rank {
  return cardFromId(id).rank;
}

export function cardSuit(id: CardId): Suit {
  return cardFromId(id).suit;
}

export function cardRankIndex(id: CardId): number {
  return cardFromId(id).rankIndex;
}

export const ALL_CARDS: readonly CardId[] = CARDS.map((c) => c.id);
