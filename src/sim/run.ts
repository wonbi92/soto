import { CONTENT } from '../content';
import { createGame, step } from '../core';
import type { Action, CharmId, FailReason, GameState, Night, Rules } from '../core';
import { blindBot, casualBot, randomBot, scatterBot, strongBot } from './bots';
import type { Bot } from './bots';
import { createRandom } from './random';

export type BotName = 'random' | 'casual' | 'blind' | 'scatter' | 'strong';
export const BOT_NAMES: readonly BotName[] = ['random', 'casual', 'blind', 'scatter', 'strong'];

/** What happened in one night. A bot never undoes and never continues after failing. */
export interface RunResult {
  seed: number;
  /** `limit`: stopped after `MAX_PLACEMENTS`, counted as a loss. */
  result: 'won' | FailReason | 'limit';
  placements: number;
  /** Watches completed. */
  watches: number;
  banished: { line: number; charm: number; shield: number };
  /** How many of `banished.line` came from the trap. */
  trapBanished: number;
  lines: number;
  /** Charm fires by kind. */
  fires: Partial<Record<CharmId, number>>;
  /** Charms owned at the end, sorted, e.g. `love+ward`. */
  build: string;
  gaugeFills: number;
  gaugeUses: number;
  blocksBroken: number;
  actions: Action[];
}

export const MAX_PLACEMENTS = 400;

export function createBot(name: BotName, botSeed: number): Bot {
  if (name === 'random') return randomBot(createRandom(botSeed));
  if (name === 'casual') return casualBot(createRandom(botSeed));
  if (name === 'blind') return blindBot(createRandom(botSeed));
  return name === 'scatter' ? scatterBot(createRandom(botSeed)) : strongBot();
}

/** Plays one night to its end. `watch` sees every state, for printing a game. */
export function runNight(
  night: Night,
  rules: Partial<Rules>,
  bot: Bot,
  watch?: (before: GameState, action: Action, after: GameState) => void,
): RunResult {
  let state = createGame(night, rules, CONTENT);
  const run: RunResult = {
    seed: night.seed,
    result: 'limit',
    placements: 0,
    watches: 0,
    banished: { line: 0, charm: 0, shield: 0 },
    trapBanished: 0,
    lines: 0,
    fires: {},
    build: '',
    gaugeFills: 0,
    gaugeUses: 0,
    blocksBroken: 0,
    actions: [],
  };
  while ((state.status === 'playing' || state.status === 'picking') && state.turn < MAX_PLACEMENTS) {
    const action = bot(state);
    const { state: next, events, error } = step(state, action);
    if (error) throw new Error(`Bot chose an illegal action (${error}): ${JSON.stringify(action)}`);
    watch?.(state, action, next);
    run.actions.push(action);
    if (action.type === 'useGauge') run.gaugeUses++;
    let source = '';
    for (const e of events) {
      if (e.type === 'linesCleared') {
        source = e.source;
        run.lines += e.lines.length;
      } else if (e.type === 'spiritBanished') {
        run.banished[e.reason]++;
        if (e.reason === 'line' && source === 'trap') run.trapBanished++;
      } else if (e.type === 'charmFired') run.fires[e.charm] = (run.fires[e.charm] ?? 0) + 1;
      else if (e.type === 'gaugeChanged' && e.to === state.rules.gaugeMax) run.gaugeFills++;
      else if (e.type === 'blockBroken') run.blocksBroken++;
    }
    state = next;
  }
  run.placements = state.turn;
  run.build = state.charms.map((c) => c.id).sort().join('+');
  run.watches = state.status === 'won' ? night.watches.length : state.watch;
  if (state.status === 'won') run.result = 'won';
  else if (state.failReason) run.result = state.failReason;
  return run;
}

/** Plays a night once per seed. The seed changes the pieces and charm offers; the spawn table stays. */
export function runSeeds(night: Night, rules: Partial<Rules>, bot: BotName, seeds: number[]): RunResult[] {
  return seeds.map((seed) => runNight({ ...night, seed }, rules, createBot(bot, seed * 7919 + 1)));
}

/**
 * Plays a night with the strong bot and a fixed charm build: the night offers only the build's charms and the bot takes
 * each once (twice if listed twice). Shows what a build is worth, apart from the luck of the offers.
 */
export function runBuild(night: Night, rules: Partial<Rules>, build: CharmId[], seeds: number[]): RunResult[] {
  const offered = { ...night, charms: [...new Set(build)] };
  return seeds.map((seed) => runNight({ ...offered, seed }, rules, strongBot(undefined, undefined, build)));
}

/** Averages over many runs. */
export interface Summary {
  runs: number;
  winRate: number;
  gateLosses: number;
  stuckLosses: number;
  placements: number;
  /** Average placements of won nights only. */
  winPlacements: number;
  lines: number;
  banished: number;
  trapBanished: number;
  charmBanished: number;
  shieldBanished: number;
  fires: number;
  /** Average charm fires of won nights only. */
  winFires: number;
  firesByKind: Partial<Record<CharmId, number>>;
  gaugeFills: number;
  gaugeUses: number;
  blocksBroken: number;
}

export function summarize(results: RunResult[]): Summary {
  const mean = (pick: (r: RunResult) => number, list = results) =>
    list.length === 0 ? 0 : list.reduce((sum, r) => sum + pick(r), 0) / list.length;
  const count = (result: RunResult['result']) => results.filter((r) => r.result === result).length;
  const kinds = [...new Set(results.flatMap((r) => Object.keys(r.fires) as CharmId[]))].sort();
  const firesByKind = Object.fromEntries(kinds.map((kind) => [kind, mean((r) => r.fires[kind] ?? 0)]));
  return {
    runs: results.length,
    winRate: count('won') / Math.max(1, results.length),
    gateLosses: count('gate'),
    stuckLosses: count('stuck') + count('limit'),
    placements: mean((r) => r.placements),
    winPlacements: mean((r) => r.placements, results.filter((r) => r.result === 'won')),
    lines: mean((r) => r.lines),
    banished: mean((r) => r.banished.line + r.banished.charm + r.banished.shield),
    trapBanished: mean((r) => r.trapBanished),
    charmBanished: mean((r) => r.banished.charm),
    shieldBanished: mean((r) => r.banished.shield),
    fires: Object.values(firesByKind).reduce((a, b) => a + b, 0),
    winFires: mean((r) => Object.values(r.fires).reduce((a, b) => a + b, 0), results.filter((r) => r.result === 'won')),
    firesByKind,
    gaugeFills: mean((r) => r.gaugeFills),
    gaugeUses: mean((r) => r.gaugeUses),
    blocksBroken: mean((r) => r.blocksBroken),
  };
}
