/** Measures every round. `npx tsx sketches/pouch/scripts/sim.ts [random pouches] [climbs]` */
import { fight, ROUNDS } from '../core';
import { climb, contents, dice, fill, fusions, kinds, mergeAll, owned, randomPouch, score } from './search';

const N = Number(process.argv[2] ?? 4000);
const CLIMBS = Number(process.argv[3] ?? 40);
const only = process.argv[4] ? process.argv[4].split(',').map(Number) : ROUNDS.map((_, i) => i + 1);
const pct = (n: number, of: number): string => `${((100 * n) / of).toFixed(n * 1000 < of * 10 ? 2 : 0)}%`;

for (const no of only) {
  const round = no - 1;
  const { foe } = ROUNDS[round]!;
  const d = dice(no * 7919);
  let wins = 0;
  const times: number[] = [];
  const lost: number[] = [];
  for (let i = 0; i < N; i++) {
    const r = fight(randomPouch(round, d), false);
    (r.won ? times : lost).push(r.time);
    if (r.won) wins++;
  }
  let merged = 0;
  const all = mergeAll(owned(round));
  const M = N / 4;
  for (let i = 0; i < M; i++) if (fight(fill(all, d), false).won) merged++;

  const sets = new Map<string, string>();
  const byFusion = new Set<string>();
  const byKind = new Set<string>();
  let found = 0;
  const won: number[] = [];
  for (let i = 0; i < CLIMBS; i++) {
    const c = climb(round, d, 6000);
    if (c.score < 0) continue;
    found++;
    won.push(fight(c.run, false).time);
    byFusion.add(fusions(c.run));
    byKind.add(kinds(c.run));
    sets.set(contents(c.run).join(' '), '');
  }
  const best = (ban: object): string => {
    let top = -9;
    for (let i = 0; i < CLIMBS && top < 0; i++) top = Math.max(top, climb(round, d, 6000, ban).score);
    return top > 0 ? 'can win' : `not found, best leaves ${(-top * 100).toFixed(0)}% of its health`;
  };
  // Somebody who never thinks: changes one thing at random, fights, keeps the change if it went better.
  const tries: number[] = [];
  for (let i = 0; i < 60; i++) {
    let fights = 0;
    climb(round, d, 3000, {}, (r) => (fights++, score(r)), true);
    tries.push(fights);
  }
  tries.sort((a, b) => a - b);
  const mean = (l: number[]): string => (l.length ? (l.reduce((a, b) => a + b, 0) / l.length / 10).toFixed(1) : '-');
  console.log(`\n${no} ${foe.name} ${JSON.stringify({ ...foe, name: undefined })}`);
  console.log(`  random pouches win ${pct(wins, N)}; merge all and fill wins ${pct(merged, M)}`);
  console.log(`  climbs that found a win ${found}/${CLIMBS}; different contents ${sets.size}, kinds of items ${byKind.size}, sets of fusions ${byFusion.size}`);
  console.log(`  without fusions: ${best({ fuse: true })}; without helpers: ${best({ help: true })}`);
  console.log(`  blind trial and error: half have won after ${tries[30]} fights, a tenth after ${tries[6]}`);
  console.log(`  seconds: winning random ${mean(times)}, winning climbs ${mean(won)}, lost ${mean(lost)}`);
  for (const s of [...sets.keys()].slice(0, 4)) console.log(`    ${s}`);
}
