// Plays many nights with simple bots: npm run sim [seeds] [part of a label]
import { CHARMS, PAIRS, SPIRITS, isLeader } from '../src/content';
import { createGame, scoreChain, step, type CharmState, type GameState, type Kind } from '../src/core';
import { DECENT, ORDINARY, PERFECT, STRATEGIES, arrange, bestMove, type Reach, type Strategy } from './bot';

const seeds = Number(process.argv[2] ?? 200);
const only = process.argv[3] ?? '';
const median = (list: number[]): number => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;
const percent = (n: number): string => `${Math.round((100 * n) / seeds)}%`.padStart(4);

function night(strategy: Strategy, seed: number, reach: Reach) {
  let noise = seed * 7919;
  const random = (): number => (noise = (noise * 48271) % 2147483647) / 2147483647;
  let state: GameState = createGame(seed);
  const late: number[] = [];
  const spans: number[] = [];
  let lastStep = 0;
  while (state.status === 'play' || state.status === 'stall') {
    const action = state.status === 'stall' ? strategy.shop(state, random) : { type: 'move' as const, path: bestMove(state, reach) };
    if (action.type === 'leave' && strategy.orders) state = { ...state, charms: arrange(state.charms, state) };
    const spirit = state.spirit;
    const result = step(state, action);
    if (result.error) throw new Error(`${strategy.name}: ${result.error}`);
    state = result.state;
    for (const e of result.events) {
      if (e.type === 'scored' && spirit >= 6) late.push(e.breakdown.total);
      if (e.type === 'scored') spans.push(e.breakdown.count);
      if (e.type === 'banished' && e.stepsLeft === 0) lastStep++;
    }
  }
  return { banished: state.spirit + (state.status === 'won' ? 1 : 0), best: state.best!.total, moves: state.moves, late, spans, lastStep };
}

function report(label: string, strategy: Strategy, reach: Reach): void {
  if (!label.includes(only)) return;
  const nights = Array.from({ length: seeds }, (_, i) => night(strategy, i + 1, reach));
  const past = SPIRITS.map((_, i) => nights.filter((n) => n.banished > i).length);
  const kills = nights.reduce((sum, n) => sum + n.banished, 0);
  const chain = nights.flatMap((n) => n.spans);
  console.log(
    `${label.padEnd(36)} win ${percent(past[8]!)} | past 1-9 ${past.map(percent).join('')} | best move: median ${median(nights.map((n) => n.best))}, max ${Math.max(...nights.map((n) => n.best))}` +
      ` | watch-3 move ${median(nights.flatMap((n) => n.late))} | chain ${(chain.reduce((a, b) => a + b, 0) / chain.length).toFixed(1)} | moves ${median(nights.map((n) => n.moves))}` +
      ` | banished on last step ${Math.round((100 * nights.reduce((sum, n) => sum + n.lastStep, 0)) / Math.max(1, kills))}%`,
  );
}

console.log(`spirits: ${SPIRITS.map((s, i) => `${s.luck}/${s.steps}${isLeader(i) ? '*' : ''}`).join(' ')} · ${seeds} seeds`);
for (const strategy of Object.values(STRATEGIES)) report(strategy.name, strategy, DECENT);
console.log('\nBuild against chain-finding:');
report('strong build, chains of 3-4', STRATEGIES.reader, ORDINARY);
report('strong build, only chains of 3', STRATEGIES.reader, 3);
report('random build, perfect chains', STRATEGIES.random, PERFECT);
report('no charms, perfect chains', STRATEGIES.none, PERFECT);

/** The best a set of level-1 charms does with one ordinary move, over every situation. */
function peak(ids: string[]): number {
  const state = { coins: 20, spent: 10 };
  let top = 0;
  const value = (id: string): number => ({ scholar: 8, nerve: 3 })[id] ?? 0;
  const charms: CharmState[] = ids.map((id) => ({ id, level: 1, value: value(id) }));
  const more = ids.includes('bridge') ? 2 : 0;
  for (const row of charms.length > 1 ? [charms, [...charms].reverse()] : [charms]) {
    for (let kind = 0 as Kind; kind < 5; kind++) {
      const at = { ...state, charms: row, prevKind: kind, steps: 1, taken: 4 };
      top = Math.max(top, scoreChain(at, kind, 4 + more, kind === 3 ? 4 + more : more).total);
    }
  }
  return top;
}
console.log('\nPairs, one move of 4 orbs (20 coins, last step, same luck again): alone → together');
const alone = Object.fromEntries(CHARMS.map((c) => [c.id, peak([c.id])]));
const names = Object.fromEntries(CHARMS.map((c) => [c.id, c.name]));
const named = PAIRS.map((p) => ({ p, together: peak([...p.ids]) })).sort((a, b) => b.together - a.together);
for (const { p, together } of named) console.log(`${p.name.padEnd(10)} ${p.ids.map((id) => `${names[id]} ${alone[id]}`).join(' + ')} → ${together}`);
