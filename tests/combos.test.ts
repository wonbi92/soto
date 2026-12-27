import { describe, expect, it } from 'vitest';
import { COMBO_TEXT, CONTENT } from '../src/content';
import { COMBO_IDS, charmsSetOff, createGame, step, validateNight } from '../src/core';
import type { CharmId, ComboId, GameState, Line } from '../src/core';
import { act, board, dot, draw, ofType, testNight } from './helpers';

const row = (index: number): Line => ({ axis: 'row', index });
const col = (index: number): Line => ({ axis: 'col', index });

/** A dot at (2,4) clears row 2. Spirit ids in reading order: 1 at (0,0), 2 at (1,1), 3 at (3,3). */
const ONE_ROW = ['b....', '.b...', '####.', '...b.', '.....'];

function withCharms(charms: [CharmId, Line | null][], combos: ComboId[] = [...COMBO_IDS], state: Partial<GameState> = {}, grid = ONE_ROW) {
  return board(grid, {
    night: { combos },
    rules: { charmMode: charms[0][1] ? 'line' : 'equipped' },
    state: { charms: charms.map(([id, line]) => ({ id, line })), ...state },
  });
}
const fired = (s: GameState) => ofType(act(s, dot(2, 4)).events, 'charmFired').map((e) => [e.charm, e.linked ?? false]);

describe('link', () => {
  it('sets off charms on neighbouring lines, along the whole group', () => {
    const s = withCharms([['wealth', row(4)], ['study', row(3)], ['health', row(2)], ['love', row(0)]]);
    expect(fired(s)).toEqual([['wealth', true], ['study', true], ['health', false]]);
    expect(charmsSetOff(s, [row(2)])).toEqual([
      { index: 0, linked: true },
      { index: 1, linked: true },
      { index: 2, linked: false },
    ]);
  });

  it('does not cross from rows to columns, and is off unless the night lists it', () => {
    expect(fired(withCharms([['wealth', row(2)], ['study', col(3)]]))).toEqual([['wealth', false]]);
    expect(fired(withCharms([['wealth', row(2)], ['study', row(3)]], []))).toEqual([['wealth', false]]);
  });

  it('a linked charm works from its own line', () => {
    const { events } = act(withCharms([['health', row(2)], ['love', row(1)]]), dot(2, 4));
    // Next to row 1 are rows 0 and 2; row 3 is out of reach.
    expect(ofType(events, 'spiritFrozen').map((e) => e.id)).toEqual([1]);
  });
});

describe('wardSweep', () => {
  it('a ward with company needs no second line and also takes every frozen spirit', () => {
    const s = withCharms([['ward', row(2)], ['study', row(1)]]);
    s.spirits[0].frozen = 1;
    const { state, events } = act(s, dot(2, 4));
    expect(state.spirits).toEqual([]);
    expect(ofType(events, 'spiritBanished').map((e) => [e.id, e.reason])).toEqual([[2, 'charm'], [3, 'charm'], [1, 'charm']]);
  });

  it('fires last, so a love charm in the same clear feeds it whatever the order gained', () => {
    const s = withCharms([['ward', row(2)], ['love', row(1)]]);
    expect(fired(s)).toEqual([['love', true], ['ward', false]]);
    expect(act(s, dot(2, 4)).state.spirits).toEqual([]);
  });

  it('a ward alone still needs two lines', () => {
    expect(fired(withCharms([['ward', row(2)]]))).toEqual([]);
    expect(fired(withCharms([['ward', row(2)], ['study', row(1)]], ['link']))).toEqual([['study', true]]);
  });

  it('works in equipped mode', () => {
    expect(act(withCharms([['ward', null], ['love', null]]), dot(2, 4)).state.spirits.map((sp) => sp.id)).toEqual([1]);
  });
});

describe('wealthGauge', () => {
  const pair: [CharmId, Line][] = [['wealth', row(2)], ['study', row(3)]];

  it('fills the gauge by 3 with company, up to the maximum', () => {
    const start = (gauge: number) => ({ ...withCharms(pair, undefined, { gauge }), spirits: [] });
    const s = start(0);
    s.rules = { ...s.rules, gaugeMax: 5 };
    expect(act(s, dot(2, 4)).state).toMatchObject({ gauge: 3, coins: 2 });
    expect(act({ ...s, gauge: 4 }, dot(2, 4)).state.gauge).toBe(5);
    expect(act({ ...s, rules: { ...s.rules, gauge: false } }, dot(2, 4)).state.gauge).toBe(0);
  });

  it('gives only coins when it fires alone', () => {
    expect(act(withCharms([pair[0]]), dot(2, 4)).state).toMatchObject({ gauge: 0, coins: 2 });
  });
});

describe('opening pick', () => {
  const night = testNight({ openingPick: true });

  it('offers charms before the first turn, with the hand already dealt', () => {
    const s = createGame(night, {}, CONTENT);
    expect(s).toMatchObject({ status: 'picking', watch: 0, turn: 0, charmDraws: 3 });
    expect(new Set(s.offers).size).toBe(3);
    expect(s.hand.every((id) => id !== null)).toBe(true);
    expect(step(s, dot(0, 0)).error).toBe('wrong_status');
    const next = act(s, { type: 'pickCharm', offer: 0, line: row(1) }).state;
    expect(next).toMatchObject({ status: 'playing', watch: 0, turn: 0, charms: [{ id: s.offers[0], line: row(1) }] });
    expect(draw(next)).toEqual(draw(createGame(testNight(), {}, CONTENT)));
  });

  it('is validated together with the combos', () => {
    expect(validateNight({ ...night, combos: [...COMBO_IDS] }, CONTENT)).toEqual([]);
    expect(validateNight({ ...night, charms: [] }, CONTENT)).toHaveLength(1);
    expect(validateNight({ ...night, combos: ['nope' as ComboId] }, CONTENT)).toHaveLength(1);
  });
});

it('every combination rule has a player text', () => {
  expect(Object.keys(COMBO_TEXT).sort()).toEqual([...COMBO_IDS].sort());
});
