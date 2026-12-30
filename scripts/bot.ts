/** Ways of playing, from careless to thorough. They run on scripts/fast.ts, which plays by the same rules as the game. */
import { createGame, type LevelDef } from '../src/core';
import { Board, type Pos } from './fast';

export type Rng = (n: number) => number;
type Pick = (b: Board, p: Pos, moves: number[], rng: Rng) => number;
export interface Play { won: boolean; full: boolean; taps: number; fires: number; pairs: number; burnt: number; peak: number; order: number[]; end: Pos }

export const board = (def: LevelDef): Board => new Board(def, createGame(def));

export function play(b: Board, pick: Pick, rng: Rng, from = b.start, until: (p: Pos) => boolean = () => false): Play {
  let p = from;
  const order: number[] = [];
  let peak = 0;
  while (!p.status && !until(p)) {
    const lane = pick(b, p, b.moves(p), rng);
    order.push(lane);
    p = b.tap(p, lane);
    peak = Math.max(peak, p.held.length);
  }
  return { won: p.status === 1, full: p.status === -1 && p.held.length > 3, taps: order.length, fires: p.fires, pairs: p.pairs, burnt: p.burnt, peak, order, end: p };
}

export const random: Pick = (_, __, moves, rng) => moves[rng(moves.length)]!;

/** "Just keeps sending": never parks a buried colour while any head has something to do. */
export const sender: Pick = (b, p, moves, rng) => {
  const go = moves.filter((l) => b.reaches(p, b.head(p, l)!.kind));
  return (go.length ? go : moves)[rng((go.length || moves.length))]!;
};

/**
 * Somebody who does not work anything out: sees which heads have something to do, and never asks what a tap would lead to.
 * Sends one of those, now the one with the most open tags, now any. With fewer than two waiting, `park` is the chance of holding
 * a buried colour instead. A third is only parked when nothing else can move.
 */
export const casual = (park: number): Pick => (b, p, moves, rng) => {
  const kind = (l: number) => b.head(p, l)!.kind;
  const open = moves.filter((l) => b.reaches(p, kind(l)));
  const buried = moves.filter((l) => !open.includes(l));
  if (!open.length || (buried.length && p.held.length < 2 && rng(100) < park * 100)) return buried[rng(buried.length)]!;
  if (rng(2)) return open[rng(open.length)]!;
  return open.reduce((a, l) => (b.open(p, kind(l)) > b.open(p, kind(a)) ? l : a));
};
/** From hardly ever parking to parking most of the time. The middle one is what levels are tuned to. */
export const CASUAL = { shy: 0.15, middle: 0.35, eager: 0.65 } as const;

/**
 * Somebody who works it out, much better than a person can: parks at most two, reads the lanes `depth` taps ahead of the one at hand, wants fire where talismans are short.
 * `wobble` is how far a judgement may be off, so that repeated plays differ.
 */
export const owner = (depth: number, wobble = 4): Pick => (b, p, moves, rng) => {
  const value = (q: Pos, d: number): number => {
    if (q.status === 1) return 1000;
    if (q.status === -1) return -1000;
    const crowd = q.held.length > 2 ? 400 * (q.held.length - 2) : 0;
    if (d === 0) return -b.short(q) * 4 - q.left * 0.4 - crowd;
    let best = -Infinity;
    for (const l of b.moves(q)) best = Math.max(best, value(b.tap(q, l), d - 1));
    return best - crowd;
  };
  let best = -Infinity;
  let pick = moves[0]!;
  for (const l of moves) {
    const v = value(b.tap(p, l), depth) + rng(wobble * 10 + 1) / 10;
    if (v > best) {
      best = v;
      pick = l;
    }
  }
  return pick;
};

/** Answers whether a position can still be won, and remembers. Null when it cannot be settled within the limit. */
export function winnable(b: Board, limit = 3_000_000): (p: Pos) => boolean | null {
  const memo = new Map<string, boolean>();
  const go = (p: Pos): boolean | null => {
    if (p.status) return p.status === 1;
    const key = b.key(p);
    const known = memo.get(key);
    if (known !== undefined) return known;
    if (memo.size > limit) return null;
    const next = b.moves(p).map((l) => b.tap(p, l)).sort((x, y) => b.short(x) - b.short(y) || x.held.length - y.held.length);
    let unsure = false;
    for (const q of next) {
      const won = go(q);
      if (won) {
        memo.set(key, true);
        return true;
      }
      if (won === null) unsure = true;
    }
    if (unsure) return null;
    memo.set(key, false);
    return false;
  };
  return go;
}

export interface Search { order: number[] | null; states: number; done: boolean }
/** Looks through every order of taps for a win with at most `pairs` fires passed on and `parked` talismans waiting at once. */
export function solve(b: Board, { pairs = Infinity, parked = 3, limit = 2_000_000 } = {}): Search {
  const seen = new Map<string, number>();
  let done = true;
  const go = (p: Pos, order: number[]): number[] | null => {
    if (p.status === 1) return order;
    if (p.status === -1 || p.held.length > parked) return null;
    const key = b.key(p);
    const known = seen.get(key);
    if (known !== undefined && known <= p.pairs) return null;
    if (seen.size >= limit) {
      done = false;
      return null;
    }
    seen.set(key, p.pairs);
    const next = b.moves(p).map((l) => [l, b.tap(p, l)] as const).filter(([, q]) => q.pairs <= pairs);
    next.sort((x, y) => b.short(x[1]) - b.short(y[1]) || x[1].held.length - y[1].held.length);
    for (const [l, q] of next) {
      const found = go(q, [...order, l]);
      if (found || !done) return found;
    }
    return null;
  };
  const order = go(b.start, []);
  return { order, states: seen.size, done: done || order !== null };
}
/** The fewest pairs any winning line needs; null when that could not be settled. */
export function fewestPairs(b: Board, limit?: number): number | null {
  for (let n = 0; n < 20; n++) {
    const s = solve(b, { pairs: n, ...(limit ? { limit } : {}) });
    if (s.order) return n;
    if (!s.done) return null;
  }
  return null;
}
/** Whether every order of taps wins, and the fewest fires on the way. */
export function anyOrder(b: Board, limit = 400_000): { losable: boolean; minFires: number } {
  const memo = new Map<string, number>();
  let losable = false;
  const go = (p: Pos): number => {
    if (p.status === -1) losable = true;
    if (p.status) return 0;
    const key = b.key(p);
    const known = memo.get(key);
    if (known !== undefined) return known;
    if (memo.size > limit) throw new Error('too many states');
    const best = Math.min(...b.moves(p).map((l) => {
      const q = b.tap(p, l);
      return q.fires - p.fires + go(q);
    }));
    memo.set(key, best);
    return best;
  };
  const minFires = go(b.start);
  return { losable, minFires };
}
