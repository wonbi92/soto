/**
 * The measurements of the README, for one year. `sim.ts [part ...]`; parts: players, calls, last, build, open, loadout, relief, saves, length, heavy. Without one, all of them.
 * SIM_YEAR=rat|ox|tiger (the first if nothing is said), SIM_SCALE=0.1 for a quick look, SIM_TOOLS=sieve,bean for other opened tools than those a player has who comes to the year for the first time.
 * Who the players are stands in players.ts.
 */
import { active, EL, EVO, fight, foeOn, layOut, NIGHTS, OPENS, piecesOf, wordOf, YEAR_IDS, YEARS, type Foe, type Tool, type Year, type YearId } from '../core';
import { finished, type Night_, type Rules, type Who } from './players';
import { pool, years as many } from './pool';

const ID = (YEAR_IDS as readonly string[]).includes(process.env.SIM_YEAR ?? '') ? (process.env.SIM_YEAR as YearId) : 'rat';
const YEAR: Year = { id: ID, lap: 0 };
/** What is open when the year is reached for the first time. */
const TOOLS: Tool[] = process.env.SIM_TOOLS !== undefined ? (process.env.SIM_TOOLS.split(',').filter(Boolean) as Tool[]) : YEAR_IDS.slice(0, YEAR_IDS.indexOf(ID)).flatMap((y) => OPENS[y] ?? []);
const SCALE = Number(process.env.SIM_SCALE ?? 1);
const N = (n: number): number => Math.max(8, Math.round(n * SCALE));
const parts = process.argv.slice(2);
const wanted = (part: string): boolean => !parts.length || parts.includes(part);
const pct = (a: number, b: number): string => `${((100 * a) / Math.max(1, b)).toFixed(1)}%`;
const mean = (l: readonly number[]): number => l.reduce((s, x) => s + x, 0) / Math.max(1, l.length);
const median = (l: readonly number[], at = 0.5): number => [...l].sort((a, b) => a - b)[Math.floor(l.length * at)] ?? 0;
const ended = (all: Night_[][]): string => `${pct(all.filter(finished).length, all.length)} of ${all.length}`;
const byNight = (all: Night_[][], f: (l: Night_[], i: number) => string): string => NIGHTS.map((n, i) => `${n.name} ${f(all.flatMap((y) => y[i] ?? []), i)}`).join(' | ');
const foeOf = (n: Night_, i: number): Foe => foeOn(YEAR, i, n.left, n.took ? n.called : []);

const SIZE: Record<Who, number> = { strong: 100, careful: 400, middling: 2000, random: 2000, habit: 2000 };
const kept = new Map<string, Promise<Night_[][]>>();
/** Years of one player; the same question is asked only once. */
function years(who: Who, rules: Rules = {}, n = SIZE[who]): Promise<Night_[][]> {
  const all: Rules = { year: ID, tools: TOOLS, ...rules };
  const key = JSON.stringify([who, N(n), all]);
  if (!kept.has(key)) kept.set(key, many(who, N(n), 1, all));
  return kept.get(key)!;
}
console.log(`${YEARS[ID].name}, ${YEARS[ID].rule}; opened: ${TOOLS.map(wordOf).join(', ') || 'nothing'}`);

if (wanted('players')) {
  console.log('\n# Who finishes the year (at most three fights a night, one for a call, no loan)');
  for (const who of ['strong', 'careful', 'middling', 'habit', 'random'] as Who[]) {
    if (who === 'habit' && ID === 'rat') continue;
    const all = await years(who);
    console.log(`${who}: ${ended(all)}`);
    console.log('  nights won        ', byNight(all, (l) => pct(l.filter((n) => n.won).length, l.length)));
    console.log('  first table wins  ', byNight(all, (l) => mean(l.map((n) => n.odds)).toFixed(2)));
    const last = all.flatMap((y) => y[5] ?? []);
    console.log('  pieces left on the last night → night won:', piecesOf(YEAR).map((_, i) => i).concat(piecesOf(YEAR).length).flatMap((k) => { const l = last.filter((n) => n.left.length === k); return l.length ? [`${k}: ${pct(l.filter((n) => n.won).length, l.length)} of ${l.length}`] : []; }).join(', '));
  }
}
if (wanted('calls')) {
  console.log('\n# Calling pieces over');
  const open = (n: Night_): boolean => n.sets.some((c) => c.odds >= 0.3 && c.odds <= 0.8);
  for (const who of ['careful', 'strong'] as Who[]) {
    const all = await years(who);
    const at = (a: number, b: number): Night_[] => all.flatMap((y) => y.slice(a, b));
    console.log(`${who}: nights 3 to 5 with a piece left to call ${pct(at(2, 5).filter((n) => n.can.length).length, at(2, 5).length)} (${byNight(all, (l, i) => (i && i < 5 ? pct(l.filter((n) => n.can.length).length, l.length) : ''))})`);
    console.log(`  nights 2 to 5 on which some number of pieces wins 30 to 80%: ${pct(at(1, 5).filter(open).length, at(1, 5).length)} (${byNight(all, (l, i) => (i && i < 5 ? pct(l.filter(open).length, l.length) : ''))}), ${at(1, 5).length} nights`);
    console.log(`  the same, if any choice of pieces that was weighed counts and not only the best one of each number: ${pct(at(1, 5).filter((n) => n.close > 0).length, at(1, 5).length)}`);
    console.log('  called 0/1/2/3', byNight(all, (l, i) => (i < 5 ? [0, 1, 2, 3].map((k) => pct(l.filter((n) => n.called.length === k).length, l.length)).join(' ') : '')));
    console.log('  called pieces beaten', byNight(all, (l, i) => (i < 5 ? pct(l.filter((n) => n.took).length, l.filter((n) => n.called.length).length) : '')));
    for (const [calls, name] of [[undefined, 'to fit the table'], ['one', 'one every night'], ['most', 'the most every night'], ['none', 'never']] as const) {
      const n = who === 'strong' ? 100 : 400;
      console.log(`  ${who}, ${name}: ${ended(calls ? await years(who, { calls }, n) : all)}`);
    }
  }
}
if (wanted('last')) {
  console.log('\n# The last night with every piece gone');
  for (const who of ['strong', 'careful', 'middling'] as Who[]) {
    const l = (await years(who)).flatMap((y) => (y[5] && !y[5].left.length ? [y[5]] : []));
    console.log(`${who}: ${l.length} such nights; the table wins ${(100 * mean(l.map((n) => n.odds))).toFixed(1)}% of single fights, under 97% on ${pct(l.filter((n) => n.odds < 0.97).length, l.length)} of them; night won within three ${pct(l.filter((n) => n.won).length, l.length)}`);
  }
  const all = (await years('strong')).flatMap((y) => y[5] ?? []);
  console.log(`strong, whatever is left: single fights ${(100 * mean(all.map((n) => n.odds))).toFixed(1)}%`);
}
if (wanted('build')) {
  console.log('\n# What the best tables look like (strong player, nights 2 to 6; "on top": did most harm)');
  const all = await years('strong');
  const count = (r: Record<string, number>, k: string): void => void (r[k] = (r[k] ?? 0) + 1);
  const show = (r: Record<string, number>, n: number, most = 9): string => Object.entries(r).sort((p, q) => q[1] - p[1]).slice(0, most).map(([k, v]) => `${k} ${pct(v, n)}`).join(', ');
  const [top, has, shape] = [{}, {}, {}] as Record<string, number>[] as [Record<string, number>, Record<string, number>, Record<string, number>];
  const per: Record<string, number>[] = NIGHTS.map(() => ({}));
  let [m, late] = [0, 0];
  for (const y of all) y.forEach((n, i) => {
    if (!i) return;
    const run = layOut(n.plan, foeOf(n, i));
    const crew = active(run);
    const { shares } = fight(run);
    const [a, b] = [...shares].sort((p, q) => q.harm - p.harm).map((s) => crew.find((c) => c.thing.id === s.id)!);
    if (!a) return;
    const name = (c: typeof a): string => (c.evo ? EVO[c.evo] : wordOf(c.thing.tool!));
    m++;
    count(top, name(a));
    count(per[i]!, name(a));
    for (const k of new Set(crew.flatMap((c) => [...(c.thing.tool ? [wordOf(c.thing.tool)] : []), ...(c.evo ? [EVO[c.evo]] : [])]))) count(has, k);
    if (i < 3) return;
    late++;
    const holds = ['kite', 'fan', 'sieve'].filter((t) => crew.some((c) => c.thing.tool === t)).map((t) => wordOf(t as Tool));
    count(shape, `[${a.thing.el ? EL[a.thing.el] : '빈'} ${name(a)}${a.bells.length ? ', 방울 곁' : ''}; 다음 ${b ? name(b) : '-'}; 버팀 ${holds.join('·') || '없음'}]`);
  });
  console.log(`on top: ${show(top, m)} (${m} tables)`);
  console.log(`by night: ${NIGHTS.slice(1).map((n, i) => `${n.name} ${show(per[i + 1]!, Object.values(per[i + 1]!).reduce((a, b) => a + b, 0), 3)}`).join(' | ')}`);
  console.log(`on the table: ${show(has, m, 14)}`);
  console.log(`commonest from 칠석 on: ${show(shape, late, 6)}`);
}
if (wanted('open')) {
  console.log('\n# Wider, not stronger: the same year with everything opened and with nothing');
  const both: Tool[] = ['sieve', 'bean'];
  for (const who of ['strong', 'careful', 'middling'] as Who[]) {
    for (const tools of [[], ['sieve'], both] as Tool[][]) {
      const all = await years(who, { tools });
      const l = all.flatMap((y) => y.slice(1));
      const on = (t: Tool): string => pct(l.filter((n) => n.plan.some((c) => c?.tool === t)).length, l.length);
      console.log(`${who}, ${tools.map(wordOf).join(' and ') || 'nothing'}: ${ended(all)}${tools.length ? `; on the table ${tools.map((t) => `${wordOf(t)} ${on(t)}`).join(', ')}` : ''}`);
    }
  }
}
if (wanted('loadout')) {
  console.log('\n# What the player brings along: the same years with each choice of opened tools');
  for (const [who, n] of [['middling', 1000], ['careful', 400]] as [Who, number][]) {
    const base = await years(who, { tools: [] }, n);
    for (const tools of [[], ['sieve'], ['bean'], ['sieve', 'bean']] as Tool[][]) {
      const all = await years(who, { tools }, n);
      // The same seeds, so the two can be told apart better than by their shares alone: years that only one of them finishes.
      const [more, less] = [all.filter((y, i) => finished(y) && !finished(base[i]!)).length, all.filter((y, i) => !finished(y) && finished(base[i]!)).length];
      const error = (100 * Math.sqrt(Math.max(0, more + less - (more - less) ** 2 / all.length))) / all.length;
      console.log(`${who}, ${tools.map(wordOf).join(' and ') || 'nothing'}: ${ended(all)}${tools.length ? `; against nothing ${((100 * (more - less)) / all.length).toFixed(1)} points, standard error ${error.toFixed(1)}` : ''}`);
    }
  }
}
if (wanted('relief')) {
  console.log('\n# Losing on purpose for the loan (five fights a night for everybody, the loan after two lost ones; who loses on purpose throws the first two and does not call that night)');
  for (const who of ['careful', 'middling', 'strong'] as Who[]) {
    const n = who === 'strong' ? 40 : SIZE[who];
    for (const [name, rules] of [['honest', {}], ['loses on the first two nights', { grind: 'early' }], ['loses on every night', { grind: 'all' }]] as [string, Rules][])
      console.log(`${who}, ${name}: ${ended(await years(who, { relief: 2, tries: rules.grind ? 3 : 5, ...rules }, n))}`);
  }
}
if (wanted('saves')) {
  console.log('\n# The lucky save (middling player): a night that looked lost and was won');
  const all = (await years('middling')).slice(0, N(400));
  const list = all.flatMap((y, s) => y.map((n, i) => ({ n, i, s: s + 1 })));
  const before = await pool<number>('peak', list.map(({ n, i, s }) => [YEAR, n.before, i, s, 1.05, n.left]));
  const short = list.filter((_, k) => before[k]! < 1);
  const bag = (await import('../core')).tokensOf(TOOLS);
  const cured = await pool<number>('peak', short.flatMap(({ n, i, s }) => n.offered.map((t) => [YEAR, n.before, i, s, 1.05, n.left, [], bag[t]])));
  const drawn = new Set(short.filter((x, k) => x.n.won && cured.slice(k * 3, k * 3 + 3).some((m) => m >= 1)).map((x) => x.s));
  // A call that was won against the odds saves no night: a lost one costs only the pieces.
  const hits = new Set(list.filter(({ n }) => n.won && !n.took && n.odds < 0.5).map((x) => x.s));
  console.log(`${all.length} years: by the draw (no table of the things in hand could win before it) ${pct(drawn.size, all.length)}; by critical hits (the night's first table wins less than half the time) ${pct(hits.size, all.length)}; either ${pct(new Set([...drawn, ...hits]).size, all.length)}`);
}
if (wanted('length')) {
  console.log('\n# Length of the fights that were won, in seconds, median; then those with three pieces beaten');
  for (const who of ['strong', 'careful', 'middling'] as Who[]) {
    const all = await years(who);
    console.log(`${who}`, byNight(all, (l) => (median(l.filter((n) => n.won).map((n) => n.time)) / 10).toFixed(1)));
    console.log('  three', byNight(all, (l) => { const t = l.filter((n) => n.took && n.called.length === 3).map((n) => n.time); return t.length ? `${(median(t) / 10).toFixed(1)} (${t.length})` : '-'; }));
  }
}
if (wanted('heavy')) {
  console.log('\n# 매운 바퀴, everything opened');
  for (const who of ['strong', 'careful', 'middling'] as Who[]) console.log(`${who}: ${ended(await years(who, { lap: 1, tools: ['sieve', 'bean'] }, who === 'strong' ? 60 : 400))}`);
}
