/**
 * The measurements of the README. `sim.ts [part ...]`; parts: players, calls, saves, variety, growth, luck, options. Without one, all of them (about an hour on four processors).
 * SIM_YEAR=mild or hot (the default): which kind of year. SIM_SCALE=0.1 for a quick look. Who the players are stands in players.ts.
 */
import { active, fight, foeOn, layOut, NIGHTS, nameOf, PIECES, type Foe, type Taste } from '../core';
import { finished, type Night_, type Rules, type Who } from './players';
import { pool, years as many } from './pool';

/** Which kind of year is measured. */
const TASTE: Taste = process.env.SIM_YEAR === 'mild' ? 'mild' : 'hot';
const years = (who: Who, n: number, from = 1, rules: Rules = {}): Promise<Night_[][]> => many(who, n, from, { taste: TASTE, ...rules });
console.log(`kind of year: ${TASTE}`);
const SCALE = Number(process.env.SIM_SCALE ?? 1);
const N = (n: number): number => Math.max(8, Math.round(n * SCALE));
const parts = process.argv.slice(2);
const wanted = (part: string): boolean => !parts.length || parts.includes(part);
const pct = (a: number, b: number): string => `${((100 * a) / Math.max(1, b)).toFixed(1)}%`;
const mean = (l: readonly number[]): number => l.reduce((s, x) => s + x, 0) / Math.max(1, l.length);
const median = (l: readonly number[], at = 0.5): number => [...l].sort((a, b) => a - b)[Math.floor(l.length * at)] ?? 0;
const ended = (all: Night_[][]): string => pct(all.filter(finished).length, all.length);
const byNight = (all: Night_[][], f: (l: Night_[], i: number) => string): string => NIGHTS.map((n, i) => `${n.name} ${f(all.flatMap((y) => y[i] ?? []), i)}`).join(' | ');

/** The crowd that a night was won or lost against, with the pieces if they were beaten. */
const foeOf = (n: Night_, i: number): Foe => foeOn(TASTE, i, n.left, n.took ? n.called : []);
let strong_: Promise<Night_[][]> | undefined;
const strong = (): Promise<Night_[][]> => (strong_ ??= years('strong', N(400)));
const middling = (rules: Rules = {}, n = 2000): Promise<Night_[][]> => years('middling', N(n), 1, rules);

if (wanted('players')) {
  console.log('\n# How far each player comes (at most three fights a night)');
  for (const who of ['strong', 'careful', 'middling', 'random'] as Who[]) {
    const all = who === 'strong' ? await strong() : await years(who, N(who === 'careful' ? 400 : 2000));
    console.log(`${who}: ${all.length} years, finished ${ended(all)}, without losing a fight ${pct(all.filter((y) => finished(y) && y.every((n) => n.won === 1)).length, all.length)}, shook the pouch in ${pct(all.flat().filter((n) => n.shook).length, all.flat().length)} of nights`);
    console.log('  nights won   ', byNight(all, (l) => pct(l.filter((n) => n.won).length, l.length)));
    console.log('  first table wins', byNight(all, (l) => mean(l.map((n) => n.odds)).toFixed(2)));
    const reached = NIGHTS.map((_, i) => all.filter((y) => y.filter((n) => n.won).length === i).length);
    console.log('  years ended after winning 0..5 nights, all 6:', reached.join(' '), all.filter(finished).length);
    const on = all.flatMap((y) => y[5]?.left.length ?? []);
    if (on.length) console.log(`  pieces left on the last night: ${mean(on).toFixed(2)} in ${on.length} years that came so far`);
    for (const k of PIECES.map((_, i) => i).concat(PIECES.length)) {
      const l = all.flatMap((y) => (y[5]?.left.length === k ? [y] : []));
      if (l.length) console.log(`    with ${k} pieces left on the last night: ${l.length} years, finished ${ended(l)}`);
    }
  }
  // As the page is played: any number of fights, the extra gift. Six fights stand for "any number".
  for (const who of ['careful', 'middling'] as Who[]) console.log(`${who}, six fights a night and the extra gift: finished ${ended(await years(who, N(who === 'careful' ? 400 : 2000), 1, { tries: 6, relief: 2 }))}`);
}
const COUNTS = [0, 1, 2, 3];
if (wanted('calls')) {
  console.log('\n# Calling pieces over');
  for (const who of ['strong', 'careful'] as Who[]) {
    for (const calls of [undefined, 'one', 'most', 'none'] as Rules['calls'][]) {
      const all = !calls && who === 'strong' ? await strong() : await years(who, N(who === 'strong' && calls ? 200 : 400), 1, calls ? { calls } : {});
      const l = all.flatMap((y) => y.slice(0, 5));
      const last = all.flatMap((y) => y[5] ?? []);
      console.log(`${who}, ${calls ? { one: 'one every night', most: 'as many as allowed every night', none: 'never any' }[calls] : 'by strength'}: ${all.length} years, finished ${ended(all)}; calls won ${pct(l.filter((n) => n.took).length, l.filter((n) => n.called.length).length)}; pieces off before the last night ${mean(last.map((n) => PIECES.length - n.left.length)).toFixed(2)}`);
      if (calls) continue;
      console.log('  called 0/1/2/3', byNight(all, (x, i) => (i < 5 ? COUNTS.map((k) => pct(x.filter((n) => n.called.length === k).length, x.length)).join(' ') : '')));
      console.log('  all nights together', COUNTS.map((k) => `${k}: ${pct(l.filter((n) => n.called.length === k).length, l.length)}`).join(', '), '; nights with pieces still on the chief', COUNTS.map((k) => `${k}: ${pct(l.filter((n) => n.left.length && n.called.length === k).length, l.filter((n) => n.left.length).length)}`).join(', '));
      const sum = all.filter((y) => y.length > 5).map((y) => y.slice(0, 5).filter((n) => n.called.length).length);
      console.log('  years by number of nights with a call 0..5', [0, 1, 2, 3, 4, 5].map((k) => sum.filter((x) => x === k).length).join(' '));
      console.log('  best set of 1, 2, 3 wins', byNight(all, (x, i) => (i < 5 ? [0, 1, 2].map((k) => mean(x.map((n) => n.sets[k]?.odds ?? 0)).toFixed(2)).join('/') : '')));
      const open = (n: Night_): boolean => n.sets.some((c) => c.odds >= 0.3 && c.odds <= 0.8);
      console.log('  some number of pieces wins 30% to 80%', byNight(all, (x, i) => (i < 5 ? pct(x.filter(open).length, x.length) : '')));
      console.log('  some set that was looked at does', byNight(all, (x, i) => (i < 5 ? pct(x.filter((n) => n.close > 0).length, x.length) : '')));
      const which = PIECES.map((p, i) => `${p.name} ${l.filter((n) => n.called.includes(i)).length}`);
      console.log('  which', which.join(', '));
    }
  }
  console.log('fight length in seconds at normal speed, median of the fights won (pauses for evolutions not counted)');
  for (const who of ['strong', 'careful', 'middling'] as Who[]) {
    const all = who === 'strong' ? await strong() : await years(who, N(who === 'careful' ? 400 : 2000));
    console.log(`  ${who}`, byNight(all, (l) => (median(l.filter((n) => n.won).map((n) => n.time)) / 10).toFixed(1)));
    for (const k of COUNTS) console.log(`    with ${k} pieces beaten`, byNight(all, (l, i) => { const t = l.filter((n) => n.won && (n.took ? n.called.length : 0) === k).map((n) => n.time); return i < 5 && t.length ? `${(median(t) / 10).toFixed(1)} (${t.length})` : '-'; }));
  }
}
if (wanted('saves')) {
  console.log('\n# The lucky save (middling player)');
  const all = await middling({}, 400);
  const list = all.flatMap((y, s) => y.map((n, i) => ({ n, i, s: s + 1 })));
  const before = await pool<number>('peak', list.map(({ n, i, s }) => [TASTE, n.before, i, s, 1.05, n.left]));
  const short = list.filter((_, k) => before[k]! < 1);
  const cured = await pool<number>('peak', short.flatMap(({ n, i, s }) => n.offered.map((t) => [TASTE, { ...n.before }, i, s, 1.05, n.left, [], t])));
  const saves = short.map((x, k) => ({ ...x, by: cured.slice(k * 3, k * 3 + 3).filter((m) => m >= 1).length }));
  const in_ = (f: (x: (typeof saves)[number]) => boolean): string => pct(new Set(saves.filter(f).map((x) => x.s)).size, all.length);
  console.log(`${all.length} years. Nights that the best table found from the things in hand cannot win before the draw: ${short.length} of ${list.length}: ${NIGHTS.map((n, i) => `${n.name} ${short.filter((x) => x.i === i).length}`).join(', ')}`);
  console.log(`years with such a night and a gift in the hand that makes it winnable: ${in_((x) => x.by > 0)}; and the night was won: ${in_((x) => x.by > 0 && x.n.won > 0)}; not every gift in the hand would have done: ${in_((x) => x.by > 0 && x.by < 3)}`);
  const low = all.filter((y) => y.some((n) => n.won && n.odds < 0.5)).length;
  const first = all.filter((y) => y.some((n) => n.won === 1 && n.odds < 0.5)).length;
  console.log(`years with a night won although its first table wins less than half the time: ${pct(low, all.length)} (at the first fight: ${pct(first, all.length)})`);
  const both = new Set([...saves.filter((x) => x.by > 0 && x.n.won).map((x) => x.s), ...all.flatMap((y, s) => (y.some((n) => n.won && n.odds < 0.5) ? [s + 1] : []))]);
  console.log(`either of the two: ${pct(both.size, all.length)}`);
}
const shape = (all: Night_[][]): void => {
  const whole = { n: 0, ab: 0, top: {} as Record<string, number>, evo: {} as Record<string, number>, lead: {} as Record<string, number> };
  for (let i = 0; i < NIGHTS.length; i++) {
    const at = { n: 0, ab: 0, top: {} as Record<string, number>, evo: {} as Record<string, number>, lead: {} as Record<string, number> };
    for (const y of all) {
      const night = y[i];
      if (!night) continue;
      const run = layOut(night.plan, foeOf(night, i));
      const { shares } = fight(run);
      const crew = active(run);
      const a = crew.find((x) => x.thing.id === [...shares].sort((p, q) => q.harm - p.harm)[0]!.id)!;
      for (const into of i ? [at, whole] : [at]) {
        into.n++;
        if (a.thing.tool === 'arrow' && a.bells.length) into.ab++;
        const t = a.evo ?? a.thing.tool!;
        into.top[t] = (into.top[t] ?? 0) + 1;
        for (const e of new Set(crew.flatMap((c) => c.evo ?? []))) into.evo[e] = (into.evo[e] ?? 0) + 1;
      }
    }
    const show = (r: Record<string, number>, n: number): string => Object.entries(r).sort((p, q) => q[1] - p[1]).map(([k, v]) => `${k} ${pct(v, n)}`).join(', ') || 'none';
    console.log(`${NIGHTS[i]!.name}: arrow beside a bell on top ${pct(at.ab, at.n)}; on top: ${show(at.top, at.n)}; on the table: ${show(at.evo, at.n)}`);
    if (i === NIGHTS.length - 1) console.log(`nights 2 to 6 together: arrow beside a bell ${pct(whole.ab, whole.n)}; on top: ${show(whole.top, whole.n)}; on the table: ${show(whole.evo, whole.n)}`);
  }
};
if (wanted('variety')) {
  console.log('\n# What the best tables look like (strong player; "on top": the tool that did most harm)');
  shape(await strong());
  const all = await strong();
  const names = new Set(all.flatMap((y) => (y[5] ? [active(layOut(y[5].plan, NIGHTS[5]!.foe)).filter((a) => a.thing.tool).map((a) => nameOf(a.thing)).sort().join()] : [])));
  console.log(`last night: ${names.size} different sets of tools in ${all.filter((y) => y[5]).length} years`);
}
if (wanted('growth')) {
  console.log('\n# Strength by night: by how much the crowd could be healthier and still be beaten with even luck (at most 8)');
  const all = (await strong()).slice(0, N(120));
  const show = (l: number[]): string => `${median(l).toFixed(2)} (quarters ${median(l, 0.25).toFixed(2)} to ${median(l, 0.75).toFixed(2)})`;
  for (let i = 0; i < NIGHTS.length; i++) {
    const l = all.flatMap((y, s) => (y[i] ? [[y[i]!, s] as const] : []));
    const own = await pool<number>('peak', l.map(([n, s]) => [TASTE, n.stock, i, s, 8, n.left]));
    const with_ = i < 5 ? await pool<number>('peak', l.map(([n, s]) => [TASTE, n.stock, i, s, 8, n.left, n.called])) : own;
    const on = with_.filter((_, k) => i === 5 || l[k]![0].called.length);
    console.log(`${NIGHTS[i]!.name}: against the night alone ${show(own)}; with what was called ${show(with_)}; only nights with a call ${show(on)} (${on.length})`);
  }
}
if (wanted('luck')) {
  console.log('\n# Critical hits');
  const best = await strong();
  console.log('best table of the night, how often it wins:', byNight(best, (l) => `${mean(l.map((n) => n.odds)).toFixed(3)} (under 0.9: ${pct(l.filter((n) => n.odds < 0.9).length, l.length)})`));
  const all = (await middling()).flat();
  console.log(`middling player, nights whose first table wins 30% to 70%: ${pct(all.filter((n) => n.odds >= 0.3 && n.odds <= 0.7).length, all.length)}; 10% to 90%: ${pct(all.filter((n) => n.odds >= 0.1 && n.odds <= 0.9).length, all.length)}`);
  // One draw, many lucks: how much of the spread of the nights won lies between the draws?
  const [draws, lucks] = [N(150), 24];
  const grid = async (rules: Rules): Promise<Night_[][][]> => {
    const flat = await pool<Night_[]>('play', Array.from({ length: draws * lucks }, (_, k) => ['middling', 1 + Math.floor(k / lucks), { taste: TASTE, ...rules, luck: 1000 + 7919 * (k % lucks) }]));
    return Array.from({ length: draws }, (_, d) => flat.slice(d * lucks, (d + 1) * lucks));
  };
  const parts_ = (g: Night_[][][], f: (y: Night_[]) => number): string => {
    const v = g.map((l) => l.map(f));
    const m = mean(v.flat());
    const whole = mean(v.flat().map((x) => (x - m) ** 2));
    const within = mean(v.map((l) => mean(l.map((x) => (x - mean(l)) ** 2)))) * (lucks / (lucks - 1));
    return `draw ${((100 * (whole - within)) / whole).toFixed(1)}%, critical hits ${((100 * within) / whole).toFixed(1)}%`;
  };
  const g = await grid({});
  console.log(`same draw, ${lucks} different lucks, ${draws} draws: spread of "finished" comes from ${parts_(g, (y) => +finished(y))}; of "nights won" ${parts_(g, (y) => y.filter((n) => n.won).length)}`);
  const sure = g.filter((l) => l.every(finished)).length;
  const never = g.filter((l) => !l.some(finished)).length;
  console.log(`draws the middling player always finishes ${pct(sure, draws)}, never ${pct(never, draws)}, now and then ${pct(draws - sure - never, draws)}`);
  const better = await years('middling', N(200), 1, { lays: 'strong' });
  const plain = await years('middling', N(200));
  console.log(`placement: the same player with the same way of choosing gifts finishes ${ended(plain)}; if the strong player lays the table, ${ended(better)}`);
  const none = await middling({ crit: [0, 0, 0, 0] });
  const flat = await middling({ crit: [15, 0, 0, 0] });
  console.log(`middling without critical hits at all ${ended(none)}; lightning not raising the chance ${ended(flat)}; as it is ${ended(await middling())}`);
}
if (wanted('options')) {
  console.log('\n# Rules that were weighed');
  for (const who of ['strong', 'careful'] as Who[])
    for (const [name, rules] of [['as it is', {}], ['no redraw', { still: true }], ['if an extra gift did not shut out a call: losing twice on purpose every night, then calling', { grind: 'open' }], ['losing twice on purpose on the first two nights, calling on the others', { grind: 'early' }]] as [string, Rules][]) {
      const all = await years(who, N(200), 1, rules);
      console.log(`${who}, ${name}: finished ${ended(all)}, pieces off before the last night ${mean(all.flatMap((y) => (y[5] ? [PIECES.length - y[5].left.length] : []))).toFixed(2)}`);
    }
}
