/** How much harm each choice of gifts can do by each night: what an 액's health may be. `npx tsx sketches/keeper/scripts/tune.ts [year] [restarts] [nights, e.g. 5,6]` */
import { links, nameOf, YEARS } from '../core';
import { choices, dice, hardest, mergedBoard, owned, randomBoard } from './search';
import { fight } from '../core';

const year = Number(process.argv[2] ?? 1) - 1;
const only = process.argv[4]?.split(',').map((n) => Number(n) - 1);
YEARS[year]!.nights.forEach((n, night) => {
  if (only && !only.includes(night)) return;
  const all = choices(year, night).map((picks) => {
    const d = dice(7);
    const h = hardest(owned(year, picks), d, Number(process.argv[3] ?? 3));
    const spread = (make: typeof randomBoard): number[] => {
      const o = h.run && { ...owned(year, picks), foe: h.run.foe };
      const l = Array.from({ length: 300 }, () => h.run.foe.hp - fight(make(o, d), false).hp).sort((a, b) => a - b);
      return [l[150]!, l[270]!];
    };
    return { picks, ...h, rnd: spread(randomBoard), mrg: spread(mergedBoard) };
  }).sort((a, b) => a.harm - b.harm);
  const at = (q: number) => all[Math.round((all.length - 1) * q)]!;
  console.log(`\n${night + 1} ${n.name} ${n.foe.name} hp ${n.foe.hp}: best harm, worst choice ${at(0).harm}, middle ${at(0.5).harm}, best choice ${at(1).harm}`);
  for (const x of [at(0), at(0.5), at(1)]) console.log(`  ${x.picks.map((p) => 'ABC'[p]).join('')} ${x.harm}  random half/tenth ${x.rnd}  merged ${x.mrg}\n     ${x.run.things.filter((t) => x.run.at[t.id] !== undefined).sort((a, b) => x.run.at[a.id]! - x.run.at[b.id]!).map((t) => `${x.run.at[t.id]}:${nameOf(t)}`).join(', ')}  ${links(x.run).map((l) => l.what).sort().join(' ')}`);
});
