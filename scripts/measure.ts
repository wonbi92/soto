import { seeded, type LevelDef } from '../src/core';
import { board, owner, play, random, sender, type Play } from './bot';
import type { Board } from './fast';

export interface Row { win: number; taps: number; fires: number; pairs: number; burnt: number; full: number }
export const average = (plays: Play[]): Row => {
  const mean = (f: (p: Play) => number) => plays.reduce((n, p) => n + f(p), 0) / (plays.length || 1);
  return { win: mean((p) => Number(p.won)), taps: mean((p) => p.taps), fires: mean((p) => p.fires), pairs: mean((p) => p.pairs), burnt: mean((p) => p.burnt), full: mean((p) => Number(p.full)) };
};
type Pick = Parameters<typeof play>[1];
export const many = (b: Board, pick: Pick, n: number): Play[] => Array.from({ length: n }, (_, i) => play(b, pick, seeded(i + 1)));

/** Plays until the first pair has fired, then just keeps sending. Null for a play that ended before that. */
export function afterFirst(b: Board, start: Pick, n: number): { plays: Play[]; tried: number } {
  const plays: Play[] = [];
  for (let i = 0; i < n; i++) {
    const rng = seeded(i + 1);
    const first = play(b, start, rng, b.start, (p) => p.pairs > 0);
    if (first.end.pairs && first.end.status !== -1) plays.push(play(b, sender, rng, first.end));
  }
  return { plays, tried: n };
}
export function measure(def: LevelDef, n: number, deep = 4) {
  const b = board(def);
  const few = Math.min(n, 60);
  return {
    random: average(many(b, random, n)),
    sender: average(many(b, sender, n)),
    owner2: average(many(b, owner(1), n)),
    owner3: average(many(b, owner(2), few * 2)),
    owner5: average(many(b, owner(deep), Math.min(n, 20))),
    after: afterFirst(b, owner(2), few * 2),
    afterRandom: afterFirst(b, random, n * 4),
  };
}
