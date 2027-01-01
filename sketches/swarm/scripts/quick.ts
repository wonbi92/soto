/** A first look while setting the numbers: how far each player comes. `quick.ts [years] [first seed]`. */
import { active, layOut, NIGHTS, fight, nameOf } from '../core';
import { finished, type Who } from './players';
import { years as many } from './pool';

const years = Number(process.argv[2] ?? 20);
const from = Number(process.argv[3] ?? 1);
for (const who of ['random', 'middling', 'strong'] as Who[]) {
  const t0 = performance.now();
  const n = who === 'strong' ? years : years * 10;
  const all = await many(who, n, from, { most: 4 });
  const at = NIGHTS.map((_, i) => all.filter((y) => y.length > i));
  console.log(who, `finish ${((100 * all.filter(finished).length) / n).toFixed(0)}%`, `${((performance.now() - t0) / n / 1000).toFixed(2)} s/year`);
  console.log('  won     ', at.map((l, i) => `${l.filter((y) => y[i]!.won).length}/${l.length}`).join('  '));
  console.log('  odds    ', at.map((l, i) => (l.reduce((s, y) => s + y[i]!.odds, 0) / l.length).toFixed(2)).join('  '));
  if (who !== 'strong') continue;
  console.log('  strength', at.map((l, i) => l.map((y) => y[i]!.more).sort((a, b) => a - b)[Math.floor(l.length / 4)]!.toFixed(2)).join('  '), '(lower quarter)', at.map((l, i) => l.map((y) => y[i]!.more).sort((a, b) => a - b)[Math.floor(l.length / 2)]!.toFixed(2)).join('  '), '(median)');
  for (const i of [2, 3, 4, 5]) {
    const top: Record<string, number> = {};
    const evo: Record<string, number> = {};
    for (const y of at[i]!) {
      const run = layOut(y[i]!.plan, NIGHTS[i]!.foe);
      const f = fight(run);
      const crew = active(run);
      const best = [...f.shares].sort((a, b) => b.harm - a.harm)[0]!;
      const a = crew.find((x) => x.thing.id === best.id)!;
      const key = `${a.thing.el ?? '-'} ${a.thing.tool}${a.bells.length ? '+bell' : ''}${a.evo ? '*' : ''}`;
      top[key] = (top[key] ?? 0) + 1;
      for (const x of new Set(crew.flatMap((c) => c.evo ?? []))) evo[x] = (evo[x] ?? 0) + 1;
    }
    console.log('  ', NIGHTS[i]!.name, 'top', JSON.stringify(top), 'evo', JSON.stringify(evo));
  }
  const y = all.find(finished);
  if (y) for (const [i, n] of y.entries()) console.log('   e.g.', NIGHTS[i]!.name, n.odds, active(layOut(n.plan, NIGHTS[i]!.foe)).map((a) => `${a.slot + 1}${nameOf(a.thing, a.ice)}${a.evo ? '*' : ''}`).join(' '));
}
