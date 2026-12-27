import { describe, expect, it } from 'vitest';
import { CONTENT } from '../src/content';
import { createGame, peekNextHand, validateNight } from '../src/core';
import type { CharmId, GameState, Night } from '../src/core';
import { act, board, dot, draw, ofType, quietWatch, testNight } from './helpers';

const EMPTY = ['.....', '.....', '.....', '.....', '.....'];

describe('spawns and full lines', () => {
  const night = { watches: [{ target: 9, period: 1000, spawns: [{ at: 0, col: 2, kind: 'basic' }] }] };
  const almost = ['##.##', '.....', '.....', '.....', '.....'];

  it('a spawn that fills the last gap clears the line in the same step', () => {
    const { state, events } = act(board(almost, { night }), dot(4, 4));
    expect(draw(state)).toEqual([...EMPTY.slice(1), '....#']);
    expect(state.banished).toBe(1);
    expect(events.map((e) => e.type).slice(-3)).toEqual(['spiritSpawned', 'linesCleared', 'spiritBanished']);
    expect(ofType(events, 'linesCleared')).toMatchObject([{ source: 'trap', lines: [{ axis: 'row', index: 0 }] }]);
  });

  it('can win the night', () => {
    const winning = { watches: [{ ...night.watches[0], target: 1 }] };
    expect(act(board(almost, { night: winning }), dot(4, 4)).state.status).toBe('won');
  });

  it('leaves the line alone with the trap off', () => {
    const { state } = act(board(almost, { night, rules: { trap: false } }), dot(4, 4));
    expect(draw(state)[0]).toBe('##b##');
  });
});

describe('reroll', () => {
  const reroll = (charms: CharmId[], offers: CharmId[], seed: number) => {
    const s = board(EMPTY, { night: { charms, seed }, state: { status: 'picking', offers, coins: 3 } });
    return act(s, { type: 'reroll' }).state.offers;
  };

  it('shows charms that were not on offer first', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const offers = reroll(['love', 'wealth', 'study', 'health', 'ward'], ['love', 'study', 'ward'], seed);
      expect(offers.slice(0, 2).sort()).toEqual(['health', 'wealth']);
      expect(new Set(offers).size).toBe(3);
    }
  });

  it('repeats charms only when the pool is too small', () => {
    expect(reroll(['love', 'wealth', 'health'], ['health', 'love', 'wealth'], 1).sort()).toEqual(['health', 'love', 'wealth']);
    expect(reroll(['love', 'wealth'], ['wealth', 'love'], 1)).toHaveLength(2);
  });
});

describe('study on the last piece of a hand', () => {
  const grid = ['.....', '.....', '####.', '.....', '.....'];
  const start = (state: Partial<GameState>) =>
    board(grid, { state: { charms: [{ id: 'study', line: { axis: 'row', index: 2 } }], hand: ['dot', null, null], ...state } });

  it('previews the hand after the one that just arrived', () => {
    for (const peek of [false, true]) {
      const { state, events } = act(start({ peek }), dot(2, 4));
      expect(ofType(events, 'handRefilled')).toHaveLength(1);
      expect(state.peek).toBe(true);
      const revealed = peekNextHand(state);
      const later = act({ ...state, hand: ['dot', null, null] }, dot(4, 4)).state;
      expect(later.hand).toEqual(revealed);
      expect(later.peek).toBe(false);
    }
  });
});

describe('continue with blocks above the spirits', () => {
  it('removes them without filling the gauge, and stops only at the top or at a spirit', () => {
    const grid = ['.....', '.....', '#....', '##...', '##b..', '##...', 'fbb.f'];
    const s = board(grid, { rules: { gauge: false } });
    const failed = act(s, dot(0, 4)).state;
    const { state, events } = act(failed, { type: 'continue' });
    // Two of the basic spirits share column 2 and stay in order.
    expect(draw(state)).toEqual(['....#', '..b..', '#....', 'fbb.f', '.....', '.....', '.....']);
    expect(ofType(events, 'gaugeChanged')).toEqual([]);
    expect(ofType(events, 'blockBroken')).toHaveLength(6);
  });
});

describe('spirits at the start of a night', () => {
  const night = testNight({ blocks: [[5, 5]], spirits: [{ row: 4, col: 2, kind: 'basic' }, { row: 9, col: 7, kind: 'fast' }] });

  it('stand on the board with a full timer', () => {
    const s = createGame(night, {}, CONTENT);
    expect(s.spirits).toEqual([
      { id: 1, kind: 'basic', row: 4, col: 2, timer: 2, frozen: 0 },
      { id: 2, kind: 'fast', row: 9, col: 7, timer: 1, frozen: 0 },
    ]);
    expect(s.nextSpiritId).toBe(3);
    expect(createGame(night, { speedBonus: -1 }, CONTENT).spirits[0].timer).toBe(1);
    expect(createGame(night, { rows: 6 }, CONTENT).spirits).toHaveLength(1);
  });

  it('are validated', () => {
    expect(validateNight(night, CONTENT)).toEqual([]);
    const bad = (spirits: Night['spirits']) => validateNight({ ...night, watches: [quietWatch()], spirits }, CONTENT);
    expect(bad([{ row: 5, col: 5, kind: 'basic' }])).toHaveLength(1);
    expect(bad([{ row: 10, col: 0, kind: 'nope' }])).toHaveLength(2);
    expect(bad([{ row: 1, col: 0, kind: 'basic' }, { row: 1, col: 0, kind: 'basic' }])).toHaveLength(1);
  });
});
