import { createGame, seeded, type LevelDef } from '../src/core';
import { bold, random, safe, type Play } from './bot';

export interface Row { win: number; taps: number; ignitions: number; best: number; chain2: number }

const average = (plays: Play[]): Row => {
  const mean = (f: (p: Play) => number) => plays.reduce((n, p) => n + f(p), 0) / plays.length;
  return {
    win: mean((p) => Number(p.won)),
    taps: mean((p) => p.taps),
    ignitions: mean((p) => p.ignitions),
    best: Math.max(...plays.map((p) => p.best)),
    chain2: mean((p) => Number(p.best > 1)),
  };
};

/** With fire off, `ignitions` is always 0. */
export function measure(def: LevelDef, fire: boolean, plays: number): { random: Row; safe: Row; bold: Play } {
  const game = createGame(def, { fire });
  const many = (f: typeof random) => average(Array.from({ length: plays }, (_, i) => f(game, seeded(i + 1))));
  return { random: many(random), safe: many(safe), bold: bold(game) };
}
