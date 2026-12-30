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
 * The way the owner plays: parks at most two, reads the lanes `depth` taps ahead of the one at hand, wants fire where talismans are short.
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
