import { nightDef, nightCost, rearranged, step, newRun, isPair, links, type Grid, type Kind, type Run, type Wisp } from '../src/core';
import { seeded } from '../src/core/rng';

export type Bot = (run: Run, rng: (n: number) => number) => Run;
const pickOne = <T>(list: readonly T[], rng: (n: number) => number): T => list[rng(list.length)]!;
const empties = (grid: Grid): number[] => grid.flatMap((c, i) => (c ? [] : [i]));

const count = (wisps: readonly Wisp[], kind: Kind): number => wisps.reduce((n, w) => n + (w.kind === kind ? w.hp : 0), 0);
export const matching = (run: Run): number => {
  const { offer, wisps } = nightDef(run.seed, run.night);
  return offer.map((k, i) => [count(wisps, k), i] as const).sort((a, b) => b[0] - a[0])[0]![1];
};
const cost = (run: Run): number => nightCost(run.night, run.grid, nightDef(run.seed, run.night).wisps);

export const random: Bot = (run, rng) => step(run, { type: 'pick', offer: rng(3), to: pickOne(empties(run.grid), rng) })!;
export const colour: Bot = (run, rng) => step(run, { type: 'pick', offer: matching(run), to: pickOne(empties(run.grid), rng) })!;

const bestPlace = (run: Run, offers: readonly number[], rng: (n: number) => number): Run => {
  let best: Run | null = null;
  let low = Infinity;
  for (const offer of offers)
    for (const to of empties(run.grid)) {
      const next = step(run, { type: 'pick', offer, to })!;
      const c = cost(next) + rng(1000) / 1e4;
      if (c < low) [best, low] = [next, c];
    }
  return best!;
};
const rearrange = (run: Run, rounds: number): Run => ({ ...run, grid: rearranged(run.night, run.grid, nightDef(run.seed, run.night).wisps, rounds).grid });
/** Tries every pick on every empty place; nothing already up is moved. */
export const place: Bot = (run, rng) => bestPlace(run, [0, 1, 2], rng);
/** The same, then moves things about while it helps. */
export const arrange: Bot = (run, rng) => rearrange(bestPlace(run, [0, 1, 2], rng), 6);
/** A random pick, arranged well: is the pick worth anything? */
export const randomArranged: Bot = (run, rng) => rearrange(bestPlace(run, [rng(3)], rng), 6);
/** The colour that matches, on its best place, with one swap at most: about what an attentive person does. */
export const careful: Bot = (run, rng) => rearrange(bestPlace(run, [matching(run)], rng), 1);

/** Plays a run to its end. `rngSeed` changes a bot's own dice, not the run. */
export function play(bot: Bot, seed: number, rngSeed = seed * 977 + 13): Run {
  const rng = seeded(rngSeed);
  let run = newRun(seed);
  while (run.status === 'day') {
    run = bot(run, rng);
    run = step(run, { type: 'night' })!;
  }
  return run;
}
export const pairsOf = (grid: Grid): string[] => [...new Set(links(grid).filter(isPair).map((l) => [...l.kinds].sort().join('')))];
/** Picks one of these lucks whenever it is offered, and arranges well: is one pair enough? */
export const only = (kinds: readonly number[]): Bot => (run, rng) => {
  const { offer } = nightDef(run.seed, run.night);
  const have = kinds.map((k) => run.grid.filter((c) => c?.kind === k).length);
  const wanted = [...kinds].sort((a, b) => have[kinds.indexOf(a)]! - have[kinds.indexOf(b)]!).find((k) => offer.includes(k as Kind));
  return rearrange(bestPlace(run, [wanted === undefined ? matching(run) : offer.indexOf(wanted as Kind)], rng), 1);
};
