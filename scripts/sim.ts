/** `npm run sim [plays]`: how three ways of playing fare on every level, with the fire rule on and off. */
import { LEVELS } from '../src/content';
import { createGame } from '../src/core';
import { exhaust, solve } from './bot';
import { measure, type Row } from './measure';

const plays = Number(process.argv[2] ?? 1000);
const pct = (x: number) => `${(100 * x).toFixed(0)}%`.padStart(4);
const cell = (r: Row) => `${pct(r.win)} ${r.taps.toFixed(1).padStart(4)}t ${r.ignitions.toFixed(1)}f max${r.best} 2+${pct(r.chain2)}`;

for (const fire of [true, false]) {
  console.log(`\nfire ${fire ? 'on' : 'off'}: win rate, taps, ignitions per level, longest chain, share of plays with a chain of 2 or more (${plays} plays)`);
  console.log('lv tags col tal | random                          | safe only                       | holds on purpose    | solvable');
  for (const def of LEVELS) {
    const m = measure(def, fire, plays);
    const cells = def.rows.join('').replaceAll('.', '');
    const units = def.lanes.join(' ').split(' ').length;
    const game = createGame(def, { fire });
    const all = def.id < 10 ? ` any order wins: ${!exhaust(game).losable}, fewest ignitions ${exhaust(game).minIgnitions}` : '';
    console.log(
      `${String(def.id).padStart(2)} ${String(cells.length).padStart(4)} ${String(new Set(cells).size).padStart(3)} ${String(units).padStart(3)} | ${cell(m.random)} | ${cell(m.safe)} | ${m.bold.won ? 'win ' : 'LOSS'} ${String(m.bold.taps).padStart(2)}t ${m.bold.ignitions}f max${m.bold.best} | ${solve(game) ? 'yes' : 'NO'}${all}`,
    );
  }
}
