/** A first look while setting the numbers: how far each player comes and what they call. `quick.ts [years] [rules as JSON] [way of calling ...]`. */
import { NIGHTS } from '../core';
import { finished, type Rules, type Who } from './players';
import { years as many } from './pool';

const years = Number(process.argv[2] ?? 20);
const rules = JSON.parse(process.argv[3] ?? '{}') as Rules;
const ways = process.argv.slice(4);
const median = (l: number[]): number => [...l].sort((a, b) => a - b)[l.length >> 1] ?? NaN;
for (const [who, calls] of (ways.length ? ways : ['random', 'middling', 'strong', 'strong-none', 'strong-one', 'strong-most']).map((w) => w.split('-') as [Who, Rules['calls']])) {
  const t0 = performance.now();
  const n = who === 'strong' ? years : years * 20;
  const all = await many(who, n, 1, { ...rules, ...(calls ? { calls } : {}) });
  const at = NIGHTS.map((_, i) => all.filter((y) => y.length > i));
  const line = (f: (i: number) => string): string => at.map((_, i) => f(i).padStart(18)).join('');
  console.log(`${who} ${calls ?? ''} finish ${((100 * all.filter(finished).length) / n).toFixed(0)}%  ${((performance.now() - t0) / n / 1000).toFixed(2)} s/year`);
  console.log('  won   ', line((i) => `${at[i]!.filter((y) => y[i]!.won).length}/${at[i]!.length}`));
  console.log('  calls ', line((i) => [0, 1, 2, 3].map((k) => at[i]!.filter((y) => y[i]!.called.length === k).length).join(' ')));
  console.log('  took  ', line((i) => `${((100 * at[i]!.filter((y) => y[i]!.took).length) / Math.max(1, at[i]!.filter((y) => y[i]!.called.length).length)).toFixed(0)}%`));
  console.log('  left  ', line((i) => (at[i]!.reduce((s, y) => s + y[i]!.left.length, 0) / at[i]!.length).toFixed(1)));
  console.log('  time  ', line((i) => String(median(at[i]!.filter((y) => y[i]!.won).map((y) => y[i]!.time)))));
  if (who !== 'strong' || calls) continue;
  console.log('  odds 123', line((i) => [0, 1, 2].map((k) => (at[i]!.reduce((s, y) => s + (y[i]!.sets[k]?.odds ?? 0), 0) / at[i]!.length).toFixed(2)).join(' ')));
  console.log('  choice', line((i) => `${((100 * at[i]!.filter((y) => y[i]!.sets.some((s) => s.odds >= 0.3 && s.odds <= 0.8)).length) / at[i]!.length).toFixed(0)}%`));
  const c: Record<number, number> = {};
  for (const y of all) for (const x of y) for (const p of x.called) c[p] = (c[p] ?? 0) + 1;
  console.log('  which ', JSON.stringify(c), 'left at the end → finished', [0, 1, 2, 3, 4, 5, 6, 7].map((k) => `${k}:${at[5]!.filter((y) => y[5]!.left.length === k && finished(y)).length}/${at[5]!.filter((y) => y[5]!.left.length === k).length}`).join(' '));
}
