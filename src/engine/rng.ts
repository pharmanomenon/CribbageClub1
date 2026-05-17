import type { CardId } from "./types";
import { ALL_CARDS } from "./deck";

/**
 * Mulberry32 — small, fast, deterministic 32-bit PRNG.
 * Pure: given the same seed, produces the same sequence.
 */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Splitmix-flavoured hash combining a seed and an integer index. */
export function hashSeed(seed: number, handIndex: number): number {
  let x = (seed ^ Math.imul(handIndex + 1, 0x9e3779b1)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

/** Deterministic deck shuffle for a given (seed, handIndex). Pure. */
export function shuffleDeck(seed: number, handIndex: number): CardId[] {
  const rng = makeRng(hashSeed(seed, handIndex));
  const deck = ALL_CARDS.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i]!;
    deck[i] = deck[j]!;
    deck[j] = tmp;
  }
  return deck;
}

/** Convenience: pick a uniform int in [0, n) from a rng. */
export function pickIndex(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}
