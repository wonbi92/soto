/** `npm run sim [plays]`: how three ways of playing fare on every level, in every mode, and which pairs of lucks fire. */
import { LEVELS, PAIR_NAMES } from '../src/content';
import { createGame, SHAPES, type Kind, type Mode } from '../src/core';
import { exhaust, solve } from './bot';
import { measure, type Row } from './measure';

const plays = Number(process.argv[2] ?? 500);
const cell = (r: Row) =>
  `${(100 * r.win).toFixed(0).padStart(3)}% ${r.taps.toFixed(1).padStart(4)}t ${r.ignitions.toFixed(1)}f ${r.pairs.toFixed(1)}p(${(100 * r.paired).toFixed(0).padStart(3)}%) ${r.burnt.toFixed(0).padStart(2)}b ${r.saved.toFixed(1)}s x${r.best}`;

const count = new Map<string, Record<string, number[]>>();
for (const mode of ['shape', 'plain', 'off'] as Mode[]) {
  console.log(`\nmode ${mode}: win, taps, ignitions, pairs (plays with one), tags burned, talismans saved when won, longest chain (${plays} plays)`);
  for (const def of LEVELS) {
    const m = measure(def, mode, plays);
    const game = createGame(def, { mode });
    const x = def.id < 6 ? exhaust(game) : null;
    const all = x ? ` | ${x.losable ? 'CAN BE LOST' : 'any order wins'}, at least ${x.minIgnitions}f ${x.minPairs}p` : '';
    console.log(`${String(def.id).padStart(2)} | random ${cell(m.random)} | safe ${cell(m.safe)} | parks two ${cell(m.duo)} | holds ${cell(m.bold)} | ${solve(game) ? 'solvable' : 'NOT SOLVABLE'}${all}`);
    if (mode === 'shape')
      for (const [bot, list] of Object.entries(m.raw))
        for (const p of list.flatMap((r) => r.pairs)) {
          const row = (count.get(p.join('')) ?? count.set(p.join(''), {}).get(p.join('')))!;
          (row[bot] ??= LEVELS.map(() => 0))[def.id - 1]! += 1 / list.length;
        }
  }
}
console.log('\npairs per play, level 1 to 12');
for (const [key, name] of Object.entries(PAIR_NAMES))
  for (const bot of ['random', 'safe', 'duo', 'bold'])
    console.log(`${name.padEnd(5, '　')} ${bot.padEnd(6)} ${(count.get(key)?.[bot] ?? LEVELS.map(() => 0)).map((n) => (n ? n.toFixed(1) : '·').padStart(4)).join('')}`);
console.log(`\ncells per shape: ${Object.entries(SHAPES).map(([k, s]) => `${['연애', '재물', '공부', '건강', '액막이'][Number(k) as Kind]} ${s.length}`).join(', ')}`);
