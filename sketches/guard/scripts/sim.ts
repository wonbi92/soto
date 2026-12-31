/** Bots over many seeds: `npx tsx sketches/guard/scripts/sim.ts [seeds]`. */
import { LANTERNS, NIGHTS, PAIR_NAMES, nightDef, resolveNight, type NightReport, type Run } from '../src/core';
import * as bots from './bots';

const N = Number(process.argv[2] ?? 1000);
const seeds = Array.from({ length: N }, (_, i) => i + 1);
const pct = (n: number, of: number): string => (of ? `${((100 * n) / of).toFixed(1)}%` : '-').padStart(6);
const lost = (reports: readonly NightReport[], only: string[]): number =>
  reports.reduce((n, r) => n + resolveNight(r.night, r.grid, nightDef(seed, r.night).wisps, only).broken.length, 0);
let seed = 0;

const rows: [string, bots.Bot][] = [
  ['random pick, random place', bots.random],
  ['matching colour, random place', bots.colour],
  ['best pick and place', bots.place],
  ['best pick and place, rearranged', bots.arrange],
  ['random pick, rearranged', bots.randomArranged],
  ['matching colour, one swap', bots.careful],
];
console.log(`${N} seeds\n${'bot'.padEnd(34)}  wins   lanterns lost per run on nights 1-${NIGHTS}`);
const runs = new Map<string, Run[]>();
for (const [name, bot] of rows) {
  const played = seeds.map((s) => bots.play(bot, s));
  runs.set(name, played);
  const nights = Array.from({ length: NIGHTS }, (_, i) => played.reduce((n, r) => n + (r.reports[i]?.broken.length ?? 0), 0) / N);
  console.log(`${name.padEnd(34)}${pct(played.filter((r) => r.status === 'won').length, N)}   ${nights.map((x) => x.toFixed(2)).join(' ')}`);
}

console.log('\nWins, replayed night by night with some pairs switched off');
console.log(`${'bot'.padEnd(34)}  2+ kinds of pair went off | still won: no pairs | best single kind`);
for (const name of ['matching colour, random place', 'best pick and place, rearranged', 'matching colour, one swap']) {
  const wins = runs.get(name)!.filter((r) => r.status === 'won');
  let two = 0;
  let none = 0;
  let one = 0;
  for (const r of wins) {
    seed = r.seed;
    if (new Set(r.reports.flatMap((x) => Object.keys(x.bursts))).size > 1) two++;
    if (lost(r.reports, []) < LANTERNS) none++;
    if (Object.keys(PAIR_NAMES).some((k) => lost(r.reports, [k]) < LANTERNS)) one++;
  }
  console.log(`${name.padEnd(34)}${pct(two, wins.length).padStart(27)} | ${pct(none, wins.length).padStart(20)} | ${pct(one, wins.length)}`);
}

console.log('\nOne pair all run long (its lucks whenever offered, placed well, one swap)');
for (const [key, name] of Object.entries(PAIR_NAMES)) {
  const won = seeds.slice(0, 400).filter((s) => bots.play(bots.only([...key].map(Number)), s).status === 'won').length;
  console.log(`  ${name.padEnd(6, '　')}${pct(won, Math.min(400, N))}`);
}

const wins = runs.get('matching colour, one swap')!.filter((r) => r.status === 'won');
const sample = wins.slice(0, 200);
const held = sample.map((r) => {
  const last = r.reports.at(-1)!.grid;
  return sample.filter((o) => o !== r && !resolveNight(NIGHTS, last, nightDef(o.seed, NIGHTS).wisps).broken.length).length / (sample.length - 1);
});
console.log(`\nWinning last houses put in front of the last night of other seeds: hold ${pct(held.reduce((a, b) => a + b, 0), held.length)} on average, the best of them ${pct(Math.max(...held), 1)}`);
const share = Object.keys(PAIR_NAMES).map((k) => [PAIR_NAMES[k]!, wins.filter((r) => r.reports.some((x) => x.bursts[k])).length] as const);
console.log(`Pairs that went off in a won run: ${share.map(([n, c]) => `${n}${pct(c, wins.length)}`).join(', ')}`);
