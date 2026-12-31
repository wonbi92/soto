/**
 * How much harm pouches can do before the lantern is out or the moon has set, so that a foe's health can be chosen.
 * `npx tsx sketches/pouch/scripts/tune.ts 6 '{"hit":9,"every":20,"shell":6}'` tries a round with other numbers.
 */
import { fight, ROUNDS, type Foe } from '../core';
import { climb, dice, fill, mergeAll, owned, randomPouch } from './search';

const [no, change] = process.argv.slice(2);
const HUGE = 1e6;
for (const round of no ? [Number(no) - 1] : ROUNDS.map((_, i) => i)) {
  const foe = ROUNDS[round]!.foe as Foe;
  if (change) Object.assign(foe, JSON.parse(change));
  const real = foe.hp;
  foe.hp = HUGE;
  const d = dice(5);
  const harm = (f: () => Parameters<typeof fight>[0], n: number): number[] => Array.from({ length: n }, () => HUGE - fight(f(), false).hp).sort((a, b) => b - a);
  const rnd = harm(() => randomPouch(round, d), 3000);
  const all = mergeAll(owned(round));
  const mrg = harm(() => fill(all, d), 1500);
  // Close to the top the plain score is flat, so the climb is told the harm itself.
  const top = (ban: object): number => Math.max(...Array.from({ length: 24 }, () => HUGE - fight(climb(round, d, 15000, ban, (r) => (HUGE - fight(r, false).hp) / real - 100).run, false).hp));
  const q = (l: number[], p: number): number => l[Math.floor((l.length - 1) * p)]!;
  console.log(`${round + 1} hp ${real} | random max ${rnd[0]} 2% ${q(rnd, 0.02)} 5% ${q(rnd, 0.05)} 10% ${q(rnd, 0.1)} 20% ${q(rnd, 0.2)} 40% ${q(rnd, 0.4)} 60% ${q(rnd, 0.6)} 80% ${q(rnd, 0.8)} min ${rnd.at(-1)} | merge all max ${mrg[0]} 5% ${q(mrg, 0.05)} median ${q(mrg, 0.5)} | best ${top({})} no fusion ${top({ fuse: true })} no helpers ${top({ help: true })}`);
}
