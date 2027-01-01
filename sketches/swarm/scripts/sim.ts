/**
 * The measurements of the README. `sim.ts [part ...]`; parts: players, wide, saves, variety, growth, luck, options. Without one, all of them (about half an hour on four processors).
 * SIM_SCALE=0.1 for a quick look. Who the players are stands in players.ts.
 */
import { active, CRIT, fight, layOut, NIGHTS, nameOf } from '../core';
import { finished, type Night_, type Rules, type Who } from './players';
import { pool, years } from './pool';

const SCALE = Number(process.env.SIM_SCALE ?? 1);
const N = (n: number): number => Math.max(8, Math.round(n * SCALE));
const parts = process.argv.slice(2);
const wanted = (part: string): boolean => !parts.length || parts.includes(part);
const pct = (a: number, b: number): string => `${((100 * a) / Math.max(1, b)).toFixed(1)}%`;
const mean = (l: readonly number[]): number => l.reduce((s, x) => s + x, 0) / Math.max(1, l.length);
const median = (l: readonly number[], at = 0.5): number => [...l].sort((a, b) => a - b)[Math.floor(l.length * at)] ?? 0;
const ended = (all: Night_[][]): string => pct(all.filter(finished).length, all.length);
const byNight = (all: Night_[][], f: (l: Night_[], i: number) => string): string => NIGHTS.map((n, i) => `${n.name} ${f(all.flatMap((y) => y[i] ?? []), i)}`).join(' | ');

let strong_: Promise<Night_[][]> | undefined;
const strong = (): Promise<Night_[][]> => (strong_ ??= years('strong', N(400), 1, { most: 2 }));
const middling = (rules: Rules = {}, n = 2000): Promise<Night_[][]> => years('middling', N(n), 1, rules);

if (wanted('players')) {
  console.log('\n# How far each player comes (at most three fights a night)');
  for (const who of ['strong', 'middling', 'random'] as Who[]) {
    const all = who === 'strong' ? await strong() : await years(who, N(2000));
    console.log(`${who}: ${all.length} years, finished ${ended(all)}, without losing a fight ${pct(all.filter((y) => finished(y) && y.every((n) => n.won === 1)).length, all.length)}, shook the pouch in ${pct(all.flat().filter((n) => n.shook).length, all.flat().length)} of nights`);
    console.log('  nights won   ', byNight(all, (l) => pct(l.filter((n) => n.won).length, l.length)));
    console.log('  first table wins', byNight(all, (l) => mean(l.map((n) => n.odds)).toFixed(2)));
    const reached = NIGHTS.map((_, i) => all.filter((y) => y.filter((n) => n.won).length === i).length);
    console.log('  years ended after winning 0..5 nights, all 6:', reached.join(' '), all.filter(finished).length);
  }
}
if (wanted('wide')) {
  console.log('\n# Years nobody can finish');
  const all = await strong();
  const lost = all.flatMap((y, i) => (finished(y) ? [] : [i + 1]));
  const hard = await pool<number>('wide', lost.map((s) => [s]));
  const stuck = lost.filter((_, i) => hard[i]);
  console.log(`${all.length} years; the strong player failed ${lost.length} (seeds ${lost.join(' ')}); of these no way was found by the wide search in ${stuck.length}: ${stuck.join(' ')} at nights ${hard.filter(Boolean).join(' ')}`);
  const eased = await pool<number>('wide', stuck.map((s) => [s, true]));
  console.log(`with the extra gift, no way in ${eased.filter(Boolean).length}`);
}
if (wanted('saves')) {
  console.log('\n# The lucky save (middling player)');
  const all = await middling({}, 400);
  const list = all.flatMap((y, s) => y.map((n, i) => ({ n, i, s: s + 1 })));
  const before = await pool<number>('peak', list.map(({ n, i, s }) => [n.before, i, s, 1.05]));
  const short = list.filter((_, k) => before[k]! < 1);
  const cured = await pool<number>('peak', short.flatMap(({ n, i, s }) => n.offered.map((t) => [{ ...n.before }, i, s, 1.05, t])));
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
      const run = layOut(night.plan, NIGHTS[i]!.foe);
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
  for (let i = 0; i < NIGHTS.length; i++) {
    const l = all.flatMap((y, s) => (y[i] ? [[y[i]!, s] as const] : []));
    const own = await pool<number>('peak', l.map(([n, s]) => [n.stock, i, s, 8]));
    const last = await pool<number>('peak', l.map(([n, s]) => [n.stock, 5, s, 8]));
    console.log(`${NIGHTS[i]!.name}: tonight needs 1, the best table has ${median(own).toFixed(2)} (quarters ${median(own, 0.25).toFixed(2)} to ${median(own, 0.75).toFixed(2)}); against the last night ${median(last).toFixed(2)}`);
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
    const flat = await pool<Night_[]>('play', Array.from({ length: draws * lucks }, (_, k) => ['middling', 1 + Math.floor(k / lucks), { ...rules, luck: 1000 + 7919 * (k % lucks) }]));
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
  for (const [name, rules] of [['as it is, no extra gift', {}], ['no redraw', { still: true }], ['one gift may wait until the next night', { hold: true }], ['six fights a night', { tries: 6 }], ['six fights, one extra gift after two lost', { tries: 6, relief: 2 }]] as [string, Rules][]) {
    const m = await middling(rules);
    const s = await years('strong', N(100), 1, rules);
    const low = m.filter((y) => y.some((n) => n.won && n.odds < 0.5)).length;
    console.log(`${name}: middling ${ended(m)}, strong ${ended(s)}; middling years with a night won below even odds ${pct(low, m.length)}`);
  }
  console.log(`lightning that does not raise the chance (now +${CRIT.bolt.join('/')}):`);
  shape(await years('strong', N(100), 1, { crit: [15, 0, 0, 0] }));
}
