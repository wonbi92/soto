/**
 * A first look while setting the numbers. `quick.ts year[+tools] player[-way of calling]:years ...`, e.g. `quick.ts ox+sieve strong:24 careful:100 strong-none:24`.
 * TUNE and TASTE (JSON, see players.ts) try out other numbers.
 */
import { active, EVO_LIST, fight, foeOn, layOut, NIGHTS, type Tool, type YearId } from '../core';
import { finished, type Night_, type Rules, type Who } from './players';
import { years as many } from './pool';

const [where = 'rat', ...ways] = process.argv.slice(2);
const [id, ...tools] = where.replace('!', '').split('+') as [YearId, ...Tool[]];
const lap = where.includes('!') ? 1 : 0;
const extra = JSON.parse(process.env.RULES ?? '{}') as Rules;
const median = (l: number[]): number => [...l].sort((a, b) => a - b)[l.length >> 1] ?? NaN;
const mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const pct = (a: number, b: number): string => `${((100 * a) / Math.max(1, b)).toFixed(0)}%`;
for (const way of ways) {
  const [name, n] = way.split(':') as [string, string];
  const [who, calls] = name.split('-') as [Who, Rules['calls']];
  const all = await many(who, Number(n), 1, { year: id, lap, tools, ...extra, ...(calls ? { calls } : {}) });
  const at = NIGHTS.map((_, i) => all.flatMap((y) => y[i] ?? []));
  const line = (f: (l: Night_[], i: number) => string): string => at.map((l, i) => f(l, i).padStart(17)).join('');
  console.log(`${where} ${name} finish ${((100 * all.filter(finished).length) / all.length).toFixed(1)}% of ${n}`);
  if (process.env.SHORT) continue;
  console.log('  won   ', line((l) => pct(l.filter((x) => x.won).length, l.length)));
  console.log('  odds  ', line((l) => mean(l.map((x) => x.odds)).toFixed(2)));
  console.log('  calls ', line((l) => [0, 1, 2, 3].map((k) => l.filter((x) => x.called.length === k).length).join(' ')));
  console.log('  took  ', line((l) => pct(l.filter((x) => x.took).length, l.filter((x) => x.called.length).length)));
  console.log('  left  ', line((l) => `${mean(l.map((x) => x.left.length)).toFixed(1)}/${mean(l.map((x) => x.can.length)).toFixed(1)} ${pct(l.filter((x) => x.can.length).length, l.length)}`));
  console.log('  time  ', line((l) => `${median(l.filter((x) => x.won).map((x) => x.time))} (${median(l.filter((x) => x.took && x.called.length === 3).map((x) => x.time))})`));
  if (who === 'random') continue;
  const end = at[5]!;
  console.log('  left at the end → finished (odds):', [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const l = end.filter((x) => x.left.length === k); return l.length ? `${k}: ${l.filter((x) => x.won).length}/${l.length} (${mean(l.map((x) => x.odds)).toFixed(2)})` : ''; }).filter(Boolean).join('  '));
  if (who === 'middling' || who === 'habit') console.log('  odds of calls', line((l) => mean(l.filter((x) => x.called.length).map((x) => x.callOdds)).toFixed(2)), ' low wins', pct(all.filter((y) => y.some((x) => x.won && x.odds < 0.5)).length, all.length));
  if (who !== 'strong' && who !== 'careful') continue;
  if (who === 'strong') console.log('  spare ', line((l) => [0.1, 0.5, 0.9].map((q) => (l.map((x) => x.more).sort((a, b) => a - b)[Math.floor(l.length * q)] ?? 0).toFixed(2)).join(' ')));
  console.log('  odds 123', line((l) => [0, 1, 2].map((k) => mean(l.filter((x) => x.sets[k]).map((x) => x.sets[k]!.odds)).toFixed(2)).join(' ')));
  const open = (x: Night_): boolean => x.sets.some((s) => s.odds >= 0.3 && s.odds <= 0.8);
  const mid = at.slice(1, 5).flat();
  console.log('  choice', line((l) => pct(l.filter(open).length, l.length)), ' nights 2-5:', pct(mid.filter(open).length, mid.length));
  const sort = (x: Night_): string => (open(x) ? 'mid' : !x.sets.length ? 'none' : x.sets.every((c) => c.odds > 0.8) ? 'easy' : x.sets.every((c) => c.odds < 0.3) ? 'hard' : 'jump');
  console.log('  no choice because', line((l) => ['none', 'easy', 'hard', 'jump'].map((k) => l.filter((x) => sort(x) === k).length).join(' ')));
  const top: Record<string, number> = {};
  const tops: Record<string, number>[] = NIGHTS.map(() => ({}));
  const has: Record<string, number> = {};
  let m = 0;
  for (const y of all) y.forEach((x, i) => {
    if (!i) return;
    const run = layOut(x.plan, foeOn({ id, lap }, i, x.left, x.took ? x.called : []));
    const crew = active(run);
    const a = crew.find((c) => c.thing.id === [...fight(run).shares].sort((p, q) => q.harm - p.harm)[0]?.id);
    if (!a) return;
    m++;
    const t = a.evo ?? a.thing.tool!;
    top[t] = (top[t] ?? 0) + 1;
    tops[i]![t] = (tops[i]![t] ?? 0) + 1;
    for (const k of new Set([...crew.flatMap((c) => c.thing.tool ?? []), ...crew.flatMap((c) => c.evo ?? [])])) has[k] = (has[k] ?? 0) + 1;
  });
  const show = (r: Record<string, number>, n = m): string => Object.entries(r).sort((p, q) => q[1] - p[1]).map(([k, v]) => `${k} ${pct(v, n)}`).join(', ');
  console.log('  on top:', show(top), ' | on the table:', show(Object.fromEntries(Object.entries(has).filter(([k]) => EVO_LIST.includes(k as never) || k === 'sieve' || k === 'bean'))));
  console.log('  on top by night:', tops.slice(1).map((r, i) => `${NIGHTS[i + 1]!.name} ${show(r, at[i + 1]!.length)}`).join(' | '));
}
