/**
 * The measurements. `npx tsx sketches/giun/scripts/sim.ts [boards] [climbs] [rounds, e.g. 8,9,10]`.
 * A fight on screen lasts its own time plus about a second and a half before and after.
 */
import { active, fight, ROUNDS, SHELL, type Run, type Without } from '../core';
import { change, climb, dice, idea, mergedBoard, pairs, randomBoard, reactions, score } from './search';

const N = Number(process.argv[2] ?? 10000);
const CLIMBS = Number(process.argv[3] ?? 40);
const only = process.argv[4]?.split(',').map((n) => Number(n) - 1);
const pct = (n: number, of: number): string => `${((100 * n) / of).toFixed(1)}%`;
const mean = (l: number[]): string => (l.length ? (l.reduce((a, b) => a + b, 0) / l.length / 10).toFixed(1) : '-');

/** What a person can add up by looking at the board: numbers against how often, with the 액's nature in mind. No fight is played. */
function looks(run: Run): number {
  const { foe } = ROUNDS[run.round]!;
  let sum = 0;
  let key = 0;
  for (const a of active(run)) {
    if (!a.every) continue;
    const { tool, el } = a.thing;
    if ((el === 'wind' || tool === 'fan') && foe.fog) key += 1 / a.every;
    if (el === 'bolt' && foe.shell) key += 1 / a.every;
    const hits = tool === 'arrow' ? a.n : tool === 'salt' ? a.n * (foe.shell && a.n < SHELL ? 2 : 4) : tool === 'fan' ? a.n * 2 : 0;
    const extra = el === 'fire' ? a.extra * (foe.burning ? 0 : foe.icy ? 2 : 1) : el === 'water' ? a.extra * (foe.icy ? 0 : foe.burning ? 4 : 2) : a.extra;
    sum += (hits + extra) / a.every;
  }
  return sum * (foe.fog || foe.shell ? Math.min(1, 0.2 + key * 8) : 1);
}

ROUNDS.forEach(({ foe }, round) => {
  if (only && !only.includes(round)) return;
  const d = dice(round + 1);
  let wins = 0;
  let merged = 0;
  let quenched = 0;
  const times: number[] = [];
  const lost: number[] = [];
  for (let i = 0; i < N; i++) {
    const board = randomBoard(round, d);
    const r = fight(board, false);
    if (r.won) wins++;
    else if (fight(board, false, { bad: true }).won) quenched++;
    (r.won ? times : lost).push(r.time);
    if (fight(mergedBoard(round, d), false).won) merged++;
  }
  const boards = new Set<string>();
  const ideas = new Set<string>();
  const kinds = new Set<string>();
  const samples: string[] = [];
  let found = 0;
  const won: number[] = [];
  for (let i = 0; i < CLIMBS; i++) {
    const c = climb(round, d, 20000);
    if (c.score <= 0) continue;
    found++;
    won.push(fight(c.run, false).time);
    boards.add(pairs(c.run));
    ideas.add(idea(c.run));
    kinds.add(reactions(c.run));
    if (samples.length < 3) samples.push(`${pairs(c.run)}  [${reactions(c.run)}]`);
  }
  const best = (ban: Without): string => {
    let top = -9;
    for (let i = 0; i < CLIMBS && top <= 0; i++) top = Math.max(top, climb(round, d, 15000, ban).score);
    return top > 0 ? 'can win' : `never won in ${CLIMBS} long searches, best leaves ${(-top * 150).toFixed(0)}% of its health`;
  };
  // Somebody who never thinks: one change at random, a fight, keep it if it went no worse.
  const tries: number[] = [];
  for (let i = 0; i < 100; i++) {
    let fights = 0;
    climb(round, d, 4000, {}, () => fights++, true);
    tries.push(fights);
  }
  tries.sort((a, b) => a - b);
  // Somebody who only reads the board and arranges until its numbers stop growing, then fights once.
  let read = 0;
  for (let i = 0; i < 100; i++) {
    let run = randomBoard(round, d);
    let s = looks(run);
    for (let k = 0; k < 400; k++) {
      let next = change(run, d);
      if (next && d(2)) next = change(next, d);
      const v = next ? looks(next) : -1;
      if (v >= s) [run, s] = [next!, v];
    }
    if (score(fight(run, false), round) > 0) read++;
  }
  console.log(`\n${round + 1} ${foe.name} hp ${foe.hp}, ${foe.far / 10} s away${foe.fog ? `, fog ${foe.fog}` : ''}${foe.shell ? `, shell ${foe.shell}` : ''}`);
  console.log(`  random boards win ${pct(wins, N)}; merge all, imbue all and fill wins ${pct(merged, N)}`);
  console.log(`  lost only because water stood beside fire: ${pct(quenched, N)} of random boards`);
  console.log(`  searches that found a win ${found}/${CLIMBS}; different boards ${boards.size}, different element-tool pairings ${ideas.size}, sets of reactions ${kinds.size}`);
  console.log(`  without helpful reactions: ${best({ good: true })}; without bells: ${best({ bells: true })}`);
  console.log(`  blind trial and error: half have won after ${tries[50]} fights, a tenth after ${tries[10]}; arranging by the numbers on the board alone wins the first fight ${read}%`);
  console.log(`  fight seconds: winning random ${mean(times)}, found wins ${mean(won)}, lost ${mean(lost)}, longest ${mean([Math.max(0, ...times, ...lost, ...won)])}`);
  for (const s of samples) console.log(`    ${s}`);
});
