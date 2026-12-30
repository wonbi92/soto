import { createGame, saved, seeded, type LevelDef, type Mode } from '../src/core';
import { bold, duo, random, safe, type Play } from './bot';

export interface Row { win: number; taps: number; ignitions: number; best: number; pairs: number; paired: number; burnt: number; saved: number }

/** Averages over all plays; `saved` over the won ones, `paired` is the share of plays with at least one named pair. */
export function average(def: LevelDef, plays: Play[]): Row {
  const mean = (f: (p: Play) => number, of = plays) => (of.length ? of.reduce((n, p) => n + f(p), 0) / of.length : 0);
  const units = saved(createGame(def));
  return {
    win: mean((p) => Number(p.won)),
    taps: mean((p) => p.taps),
    ignitions: mean((p) => p.ignitions),
    best: Math.max(...plays.map((p) => p.best)),
    pairs: mean((p) => p.pairs.length),
    paired: mean((p) => Number(p.pairs.length > 0)),
    burnt: mean((p) => p.burnt),
    saved: mean((p) => units - p.taps, plays.filter((p) => p.won)),
  };
}

export function measure(def: LevelDef, mode: Mode, plays: number) {
  const game = createGame(def, { mode });
  const many = (f: typeof random) => Array.from({ length: plays }, (_, i) => f(game, seeded(i + 1)));
  const raw = { random: many(random), safe: many(safe), duo: [duo(game)], bold: [bold(game)] };
  return { raw, random: average(def, raw.random), safe: average(def, raw.safe), duo: average(def, raw.duo), bold: average(def, raw.bold) };
}
