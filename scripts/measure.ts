import { seeded, type LevelDef } from '../src/core';
import { board, casual, CASUAL, owner, play, random, sender, winnable, type Play } from './bot';
import type { Board } from './fast';

export interface Row { win: number; taps: number; fires: number; pairs: number; burnt: number; full: number }
export const average = (plays: Play[]): Row => {
  const mean = (f: (p: Play) => number) => plays.reduce((n, p) => n + f(p), 0) / (plays.length || 1);
  return { win: mean((p) => Number(p.won)), taps: mean((p) => p.taps), fires: mean((p) => p.fires), pairs: mean((p) => p.pairs), burnt: mean((p) => p.burnt), full: mean((p) => Number(p.full)) };
};
type Pick = Parameters<typeof play>[1];
export const many = (b: Board, pick: Pick, n: number): Play[] => Array.from({ length: n }, (_, i) => play(b, pick, seeded(i + 1)));

export interface Chains {
  /** The longest chain of a play: mean, spread (standard deviation), and how it is spread out: tenth, half, ninetieth of a hundred plays. */
  longest: number;
  spread: number;
  from: number;
  middle: number;
  to: number;
  /** Taps with a chain of three or more, per play. */
  threes: number;
  /** The largest share of the house a single tap clears (median over plays). */
  most: number;
}
export function chains(b: Board, plays: Play[]): Chains {
  const long = plays.map((p) => p.end.longest).sort((x, y) => x - y);
  const most = plays.map((p) => p.end.most / b.start.left).sort((x, y) => x - y);
  const n = plays.length;
  const longest = long.reduce((x, y) => x + y, 0) / n;
  return {
    longest, spread: Math.sqrt(long.reduce((x, y) => x + (y - longest) ** 2, 0) / n),
    from: long[Math.floor(n * 0.1)]!, middle: long[n >> 1]!, to: long[Math.floor(n * 0.9)]!,
    threes: plays.reduce((x, p) => x + p.end.threes, 0) / n, most: most[n >> 1]!,
  };
}

/** Plays until the first chain of three, then just keeps sending. Null for a play that ended before that. */
export function afterFirst(b: Board, start: Pick, n: number): { plays: Play[]; tried: number } {
  const plays: Play[] = [];
  for (let i = 0; i < n; i++) {
    const rng = seeded(i + 1);
    const first = play(b, start, rng, b.start, (p) => p.threes > 0);
    if (first.end.threes && first.end.status !== -1) plays.push(play(b, sender, rng, first.end));
  }
  return { plays, tried: n };
}
export interface Slack {
  /** Of the taps on offer while the level can still be won, the share that keeps it so. */
  mean: number;
  /** The tightest tap of a play, on average, and the tightest seen at all. */
  tightest: number;
  least: number;
  /** For lost plays: how many taps before the last one it was already lost (median). */
  early: number;
  /** How many positions counted as lost without proof. */
  unsure: number;
}
export function slack(b: Board, pick: Pick, n: number): Slack {
  const judge = winnable(b);
  const { can } = judge;
  const shares: number[] = [];
  const lows: number[] = [];
  const early: number[] = [];
  for (const p of many(b, pick, n)) {
    let at = b.start;
    let low = 1;
    let doomed = -1;
    p.order.forEach((lane, i) => {
      if (doomed < 0) {
        const next = b.moves(at).map((l) => can(b.tap(at, l)));
        const share = next.filter((x) => x).length / next.length;
        shares.push(share);
        low = Math.min(low, share);
      }
      at = b.tap(at, lane);
      if (doomed < 0 && !can(at)) doomed = i;
    });
    lows.push(low);
    if (!p.won) early.push(p.order.length - 1 - doomed);
  }
  const mean = (x: number[]) => x.reduce((a, c) => a + c, 0) / (x.length || 1);
  early.sort((a, c) => a - c);
  return { mean: mean(shares), tightest: mean(lows), least: Math.min(...lows), early: early[early.length >> 1] ?? 0, unsure: judge.cut };
}

export function measure(def: LevelDef, n: number) {
  const b = board(def);
  const middle = casual(CASUAL.middle);
  const plays = many(b, middle, n);
  const eager = many(b, casual(CASUAL.eager), n);
  return {
    chains: chains(b, plays),
    eagerChains: chains(b, eager),
    random: average(many(b, random, n)),
    sender: average(many(b, sender, n)),
    shy: average(many(b, casual(CASUAL.shy), n)),
    middle: average(plays),
    eager: average(eager),
    owner: average(many(b, owner(2), Math.min(n, 40))),
    after: afterFirst(b, middle, n),
    slack: slack(b, middle, Math.min(n, 60)),
  };
}
