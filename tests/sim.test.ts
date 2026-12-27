import { describe, expect, it } from 'vitest';
import { CONTENT, NIGHTS, SAMPLE_NIGHTS } from '../src/content';
import { COMBO_IDS, createGame, resolveRules, step, validateNight } from '../src/core';
import type { Action, GameState, Night, Rules } from '../src/core';
import { contextOf, modelOf, placeShape, shapeOf, spendGauge } from '../src/sim/model';
import type { Model } from '../src/sim/model';
import { createBot, runNight, runSeeds } from '../src/sim/run';

const VARIANTS: Partial<Rules>[] = [
  {},
  { charmMode: 'equipped', spiritVsBlock: 'wait', trap: false },
  { spiritVsBlock: 'sidestep', gauge: false, shieldMax: 2 },
  { rows: 7, cols: 6, speedBonus: -1, gaugeMax: 1 },
];

/** The parts of the model that a game state holds too. */
const board = (m: Model) => ({
  blocks: m.blocks,
  spirits: m.spirits,
  delayed: m.delayed,
  gauge: m.gauge,
  shield: m.shield,
  coins: m.coins,
  watch: m.watch,
  watchTurn: m.watchTurn,
  banished: m.banished,
  total: m.total,
});

function predict(state: GameState, action: Action): Model | null {
  const ctx = contextOf(state);
  if (action.type === 'useGauge') return spendGauge(ctx, modelOf(state), action);
  if (action.type !== 'place') return null;
  const shape = shapeOf(state.defs.pieces[state.hand[action.slot]!].cells);
  return placeShape(ctx, modelOf(state), shape, action.row, action.col);
}

describe('search model', () => {
  it('agrees with the engine under every switch', () => {
    let checked = 0;
    let gauges = 0;
    const mixed: Night = { ...NIGHTS[2], id: 'mixed', combos: [...COMBO_IDS], openingPick: true, watches: NIGHTS[2].watches.map((w) => ({ ...w, target: 3 })) };
    for (const base of [...NIGHTS, ...SAMPLE_NIGHTS, mixed]) {
      for (const rules of VARIANTS) {
        for (const name of ['random', 'scatter'] as const) {
          for (let seed = 1; seed <= (name === 'random' ? 6 : 2); seed++) {
            runNight({ ...base, seed }, rules, createBot(name, seed), (before, action, after) => {
              const model = predict(before, action);
              if (!model) return;
              expect(board(model)).toEqual(board(modelOf(after)));
              expect(model.status === 'won').toBe(after.status === 'won');
              expect(model.status === 'gate').toBe(after.failReason === 'gate');
              checked++;
              if (action.type === 'useGauge') gauges++;
            });
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(3000);
    expect(gauges).toBeGreaterThan(20);
  }, 60_000);
});

describe('bots', () => {
  it('play the same game every time and never look at hidden pieces', () => {
    for (const name of ['random', 'casual', 'strong'] as const) {
      expect(runSeeds(NIGHTS[2], {}, name, [3])).toEqual(runSeeds(NIGHTS[2], {}, name, [3]));
    }
    // Changing the seed changes only what is still hidden, so the choice must not change.
    const s = createGame(NIGHTS[2], {}, CONTENT);
    const other = { ...s, night: { ...s.night, seed: s.night.seed + 1 } };
    expect(createBot('strong', 1)(other)).toEqual(createBot('strong', 1)(s));
  });

  it('count what the engine reports', () => {
    const run = runNight(NIGHTS[2], {}, createBot('strong', 1));
    let s = createGame(NIGHTS[2], {}, CONTENT);
    for (const action of run.actions) s = step(s, action).state;
    expect(s.turn).toBe(run.placements);
    expect(s.banishedTotal).toBe(run.banished.line + run.banished.charm + run.banished.shield);
    expect(run.trapBanished).toBeLessThanOrEqual(run.banished.line);
    expect(s.status === 'won').toBe(run.result === 'won');
  });
});

describe('designed nights', () => {
  it('are five valid nights on the standard board', () => {
    expect(NIGHTS.map((n) => n.id)).toEqual(['night-1', 'night-2', 'night-3', 'night-4', 'night-5']);
    for (const night of NIGHTS) {
      expect(validateNight(night, CONTENT)).toEqual([]);
      expect(resolveRules(night)).toMatchObject({ rows: 10, cols: 8 });
    }
  });

  it('can each be won with their own seed', () => {
    for (const night of NIGHTS) expect(runNight(night, {}, createBot('strong', 1)).result, night.id).toBe('won');
  }, 60_000);
});
