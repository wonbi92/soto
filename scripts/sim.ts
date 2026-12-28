// Plays many nights with simple bots: npm run sim [seeds] [hand|watch] [part of a label]
import { CHARMS, PAIRS, SPIRITS, isLeader } from '../src/content';
import { CELLS, HEALTH, createGame, reach, score, step, type Box, type GameState, type Kind, type Mode } from '../src/core';
import { STRATEGIES, arrange, choose, type Player, type Strategy } from './bot';

const seeds = Number(process.argv[2] ?? 100);
const modes = (['hand', 'watch'] as Mode[]).filter((m) => !process.argv[3] || process.argv[3] === 'all' || process.argv[3] === m);
const only = process.argv[4] ?? '';
const median = (list: number[]): number => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;
const mean = (list: number[]): number => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
const percent = (n: number): string => `${Math.round((100 * n) / seeds)}%`.padStart(4);

function night(strategy: Strategy, seed: number, mode: Mode, player: Player) {
  let noise = seed * 7919;
  const random = (): number => (noise = (noise * 48271) % 2147483647) / 2147483647;
  let state: GameState = createGame(seed, mode);
  const counts: number[] = [];
  const fires: number[] = [];
  const filled: number[] = [];
  const steps: number[] = [];
  let taken = 0;
  while (state.status === 'play' || state.status === 'stall') {
    const action = state.status === 'stall' ? strategy.shop(state, random) : mode === 'watch' ? { type: 'next' as const } : { type: 'play' as const, kind: choose(state, player) };
    if (action.type === 'leave') {
      if (strategy.orders) state = { ...state, box: arrange(state.box, state) };
      filled.push(state.box.filter(Boolean).length);
    }
    const result = step(state, action);
    if (result.error) throw new Error(`${strategy.name}: ${result.error} ${JSON.stringify(action)}`);
    state = result.state;
    for (const e of result.events) {
      if (e.type === 'scored') {
        counts.push(e.breakdown.count);
        fires.push(e.breakdown.fires.length);
      }
      if (e.type === 'took') taken++;
      if (e.type === 'banished') steps.push(SPIRITS[e.spirit]!.steps - e.stepsLeft);
    }
  }
  return { banished: state.spirit + (state.status === 'won' ? 1 : 0), best: state.best!.total, moves: state.moves, counts, fires, filled, steps, taken };
}

function report(mode: Mode, label: string, strategy: Strategy, player: Player = 'planner'): void {
  if (!label.includes(only)) return;
  const nights = Array.from({ length: seeds }, (_, i) => night(strategy, i + 1, mode, player));
  const past = SPIRITS.map((_, i) => nights.filter((n) => n.banished > i).length);
  const box = SPIRITS.map((_, i) => mean(nights.flatMap((n) => (n.filled[i] === undefined ? [] : [n.filled[i]!]))).toFixed(1));
  console.log(
    `${label.padEnd(34)} win ${percent(past[8]!)} | past 1-9 ${past.map(percent).join('')} | best move ${median(nights.map((n) => n.best))}` +
      ` | orbs ${mean(nights.flatMap((n) => n.counts)).toFixed(1)} | firings ${mean(nights.flatMap((n) => n.fires)).toFixed(1)} | moves ${median(nights.map((n) => n.moves))}` +
      ` | steps used ${mean(nights.flatMap((n) => n.steps)).toFixed(1)} | box ${box.join(' ')}`,
  );
}

for (const mode of modes) {
  console.log(`\n== ${mode} == ${SPIRITS.map((s, i) => `${s.luck[mode]}/${s.steps}${isLeader(i) ? '*' : ''}`).join(' ')} · ${seeds} seeds`);
  for (const strategy of Object.values(STRATEGIES)) report(mode, strategy.name, strategy);
  if (mode === 'hand') {
    report(mode, 'strong build, always strongest now', STRATEGIES.reader, 'greedy');
    report(mode, 'many at once, always strongest now', STRATEGIES.many, 'greedy');
    report(mode, 'strong build, always most orbs', STRATEGIES.reader, 'biggest');
  } else report(mode, 'strong build, not arranged', { ...STRATEGIES.reader, orders: false });
}
if (only) process.exit();

/** What charms at level 1 do with one ordinary move: 3 orbs, 20 coins, last step, the same luck again, in their best cells. */
function peak(ids: string[]): number {
  const more = ids.includes('bridge') ? 1 : 0;
  let top = 0;
  for (let a = 0; a < CELLS; a++) {
    for (let b = 0; b < (ids[1] ? CELLS : 1); b++) {
      if (ids[1] && a === b) continue;
      const box: Box = Array.from({ length: CELLS }, (_, i) => (i === a ? { id: ids[0]!, level: 1, value: 0 } : ids[1] && i === b ? { id: ids[1], level: 1, value: 0 } : null));
      for (let kind = 0 as Kind; kind < 5; kind++) {
        top = Math.max(top, score({ box, coins: 20, prevKind: kind, steps: 1, taken: 4 }, { kind, count: 3 + more, health: kind === HEALTH ? 3 + more : more }).total);
      }
    }
  }
  return top;
}
console.log('\nPairs, one move of 3 orbs (4 with 다리부): alone → together');
const names = Object.fromEntries(CHARMS.map((c) => [c.id, c.name]));
for (const { ids, together } of PAIRS.map((ids) => ({ ids, together: peak([...ids]) })).sort((a, b) => b.together - a.together)) {
  console.log(`${ids.map((id) => `${names[id]} ${peak([id])}`).join(' + ')} → ${together}`);
}
console.log(`\nPosition charms: ${CHARMS.filter((c) => reach(c.trigger, 4).length).map((c) => c.name).join(' ')}`);
