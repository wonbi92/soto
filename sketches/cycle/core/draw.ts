import { KINDS } from './specs';
import type { Kind, Tool } from './types';
import { bagOf } from './year';

/** Repeatable dice: the same seed always rolls the same. */
export function dice(seed: number): (n: number) => number {
  let s = seed >>> 0;
  return (n) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) % n;
  };
}
const MADE = new Map<string, readonly Kind[]>();
/** Everything in the pouch with these tools opened, one entry for each piece; a piece is known by its place in this list. */
export function tokensOf(tools: readonly Tool[]): readonly Kind[] {
  const key = tools.join();
  let out = MADE.get(key);
  if (!out) {
    const bag = bagOf(tools);
    MADE.set(key, (out = KINDS.flatMap((k) => Array.from({ length: bag[k] }, () => k))));
  }
  return out;
}
/** Three at a time. */
export const HAND = 3;

/**
 * The hands of a night, one after the other: the first draw, the draw after shaking the pouch again, then those for an extra gift.
 * Every night has its own order of all the pieces, settled by the seed alone; pieces that are gone are passed over. So another choice on an earlier night hardly changes what comes later,
 * and coming back to a night always finds the same draw. Within a hand there are three different kinds.
 */
export function hands(seed: number, night: number, gone: readonly number[], tokens: readonly Kind[]): number[][] {
  const roll = dice(Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) + Math.imul(night + 1, 0xc2b2ae35));
  const order = tokens.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = roll(i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  let rest = order.filter((i) => !gone.includes(i));
  const out: number[][] = [];
  while (rest.length) {
    const hand: number[] = [];
    for (const i of rest) if (hand.length < HAND && !hand.some((x) => tokens[x] === tokens[i])) hand.push(i);
    rest = rest.filter((i) => !hand.includes(i));
    out.push(hand);
  }
  return out;
}
/** What is still in the pouch, by kind. */
export function inside(gone: readonly number[], tools: readonly Tool[]): Record<Kind, number> {
  const out = bagOf(tools);
  const tokens = tokensOf(tools);
  for (const i of gone) out[tokens[i]!]--;
  return out;
}
