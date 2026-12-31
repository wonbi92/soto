/** Win rates by aim and by build: `npx tsx sketches/beans/scripts/sim.ts [seeds]` */
import { RATE } from '../core/game';
import { SPECS, isPair, sideKey } from '../core/specs';
import { SHAPES, makeWave } from '../core/wave';
import { wallTime } from '../core/pace';
import { measure, run, type Aim, type Pick } from './bots';

const N = Number(process.argv[2] ?? 300);
const pct = (n: number, of: number) => `${of ? Math.round((100 * n) / of) : 0}%`.padStart(5);

console.log('Wear per throw by one pair of slots, plain aim, colours neutral');
console.log('key '.padEnd(6) + SHAPES.map((s) => s.padStart(8)).join(''));
const t = measure();
for (const key of Object.keys(SPECS)) console.log((key || '-').padEnd(6) + SHAPES.map((s) => t[key]![s].toFixed(1).padStart(8)).join(''));

console.log(`\nWins over ${N} seeds`);
const secs: number[] = [];
const wall: number[] = [];
const held: Record<string, { won: number; of: number }> = {};
let most = 0;
const quick = process.argv[3] === 'quick';
for (const aim of (quick ? ['random', 'plain'] : ['random', 'plain', 'good']) as Aim[]) {
  let line = `${aim} aim`.padEnd(12);
  for (const how of ['anti', 'random', 'shape', 'colour', 'fit'] as Pick[]) {
    let won = 0;
    let throws = 0;
    for (let seed = 1; seed <= N; seed++) {
      const r = run(seed, aim, how);
      won += r.won ? 1 : 0;
      throws += r.throws;
      most = Math.max(most, r.worst);
      for (const n of r.ticks) { secs.push(n / RATE); wall.push(wallTime(n)); }
      if (how === 'fit') {
        const w = makeWave(seed).coming;
        for (const s of [w[2], w[5]]) {
          const h = (held[s!.find(Boolean)!.shape] ??= { won: 0, of: 0 });
          h.of++;
          h.won += r.won ? 1 : 0;
        }
      }
      if (how === 'random' || how === 'fit') {
        for (const side of [0, 1] as const) {
          const h = (held[`${how} ${sideKey(r.game.slots, side)}`] ??= { won: 0, of: 0 });
          h.of++;
          h.won += r.won ? 1 : 0;
        }
      }
    }
    line += `  ${how} picks ${pct(won, N)} (${(throws / N).toFixed(1)} throws)`;
  }
  console.log(line);
}
const stat = (list: number[]) => {
  const s = [...list].sort((a, b) => a - b);
  return `mean ${(s.reduce((a, b) => a + b, 0) / s.length).toFixed(1)} s, 95% ${s[Math.floor(s.length * 0.95)]!.toFixed(1)} s, worst ${s.at(-1)!.toFixed(1)} s`;
};
console.log(`\nA throw, simulated: ${stat(secs)}\nA throw, as shown:  ${stat(wall)}\nMost beans at once: ${most}`);
console.log(`\nWins by what came down, fit picks, all aims: ${SHAPES.map((s) => `${s} ${pct(held[s]!.won, held[s]!.of)}`).join('  ')}`);
for (const how of ['random', 'fit']) {
  console.log(`\nWins with a pair on the house at the end, ${how} picks, all aims`);
  for (const key of Object.keys(SPECS).filter(isPair)) {
    const h = held[`${how} ${key}`] ?? { won: 0, of: 0 };
    console.log(`${key}  ${pct(h.won, h.of)} of ${h.of}`);
  }
}
