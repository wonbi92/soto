import { describe, expect, it } from 'vitest';
import { CONTENT, SAMPLE_NIGHTS, PIECES } from '../src/content';
import { createGame, legalActionTypes, openCharmLines, replay, step, validPlacements } from '../src/core';
import type { Action, GameState, Night, Rules } from '../src/core';
import { randomInt } from '../src/core/rng';
import { act, draw, ofType, quietWatch } from './helpers';

/** Picks a random legal action of a random legal type. */
function randomAction(s: GameState, next: (size: number) => number): Action {
  const types = legalActionTypes(s);
  const type = types.includes('place') && next(4) > 0 ? 'place' : types[next(types.length)];
  const axis = next(2) === 0 ? 'row' : 'col';
  switch (type) {
    case 'place': {
      const options = validPlacements(s).flatMap((cells, slot) => cells.map((c) => ({ slot: slot as 0 | 1 | 2, ...c })));
      return { type, ...options[next(options.length)] };
    }
    case 'pickCharm': {
      const lines = openCharmLines(s);
      return { type, offer: next(s.offers.length), line: lines[next(lines.length)] };
    }
    case 'useGauge':
      return { type, axis, index: next(axis === 'row' ? s.rules.rows : s.rules.cols) };
    default:
      return { type };
  }
}

/** Plays randomly, checking every state on the way. */
function playRandomly(night: Night, rules: Partial<Rules>, botSeed: number, steps: number) {
  let n = 0;
  const next = (size: number) => randomInt(botSeed, 'charm', n++, size);
  let s = createGame(night, rules, CONTENT);
  const actions: Action[] = [];
  const hands = [...s.hand];
  while (actions.length < steps && s.status !== 'won') {
    const action = randomAction(s, next);
    const before = JSON.stringify(s);
    const result = step(s, action);
    expect(JSON.stringify(s)).toBe(before);
    if (result.error) expect(result.error).toBe('line_empty');
    actions.push(action);
    if (action.type === 'undo') hands.length = result.state.pieceDraws;
    for (const e of ofType(result.events, 'handRefilled')) hands.push(...e.hand);
    s = result.state;
    draw(s); // asserts that no cell holds both a block and a spirit
    if (s.status !== 'won') expect(legalActionTypes(s)).not.toEqual([]);
  }
  return { state: s, actions, hands };
}

const VARIANTS: Partial<Rules>[] = [
  {},
  { charmMode: 'equipped', spiritVsBlock: 'wait', trap: false },
  { spiritVsBlock: 'sidestep', gauge: false, freeUndos: 3, shieldMax: 2 },
  { rows: 6, cols: 5, speedBonus: -1, targetScale: 2 },
];

describe('determinism', () => {
  it('replaying the actions gives the same state, and states survive JSON', () => {
    let longest = 0;
    const used = new Set<string>();
    for (const night of SAMPLE_NIGHTS) {
      for (const rules of VARIANTS) {
        for (let bot = 1; bot <= 8; bot++) {
          const { state, actions } = playRandomly(night, rules, bot, 150);
          expect(replay(night, rules, actions, CONTENT)).toEqual(state);
          expect(JSON.parse(JSON.stringify(state))).toStrictEqual(state);
          longest = Math.max(longest, actions.length);
          for (const a of actions) used.add(a.type);
        }
      }
    }
    expect(longest).toBeGreaterThan(50);
    expect([...used].sort()).toEqual(['continue', 'pickCharm', 'place', 'reroll', 'undo', 'useGauge']);
  });

  it('continues identically from a saved state', () => {
    const { actions } = playRandomly(SAMPLE_NIGHTS[1], {}, 3, 60);
    const half = replay(SAMPLE_NIGHTS[1], {}, actions.slice(0, 30), CONTENT);
    const loaded = JSON.parse(JSON.stringify(half)) as GameState;
    const end = actions.slice(30).reduce((s, a) => step(s, a).state, loaded);
    expect(end).toEqual(replay(SAMPLE_NIGHTS[1], {}, actions, CONTENT));
  });

  it('does not depend on later changes to the caller’s night', () => {
    const night = structuredClone(SAMPLE_NIGHTS[0]);
    const s = createGame(night, {}, CONTENT);
    night.watches[0].target = 50;
    night.pieces.length = 0;
    expect(s).toEqual(createGame(SAMPLE_NIGHTS[0], {}, CONTENT));
  });
});

describe('piece order', () => {
  it('is the same however the game is played', () => {
    const night = SAMPLE_NIGHTS[1];
    const runs = [1, 2, 3, 4, 5, 6].map((bot) => playRandomly(night, { freeUndos: 9 }, bot, 200).hands);
    const longest = runs.reduce((a, b) => (b.length > a.length ? b : a));
    expect(longest.length).toBeGreaterThan(30);
    for (const hands of runs) expect(hands).toEqual(longest.slice(0, hands.length));
  });

  it('is unchanged by undo, gauge, reroll and continue individually', () => {
    const night: Night = { ...SAMPLE_NIGHTS[1], watches: [quietWatch(), quietWatch()] };
    const base = createGame(night, {}, CONTENT);
    base.hand = [null, null, 'dot'];
    const place: Action = { type: 'place', slot: 2, row: 0, col: 0 };
    const expected = act(base, place).state.hand;

    const undone = act(act(base, place).state, { type: 'undo' }).state;
    expect(act(undone, place).state.hand).toEqual(expected);

    const gauged = act({ ...base, gauge: 3 }, { type: 'useGauge', axis: 'row', index: 9 }).state;
    expect(act(gauged, place).state.hand).toEqual(expected);

    const picking: GameState = { ...base, status: 'picking', offers: ['love', 'ward', 'study'], coins: 3 };
    const rerolled = act(picking, { type: 'reroll' }).state;
    const picked = act(rerolled, { type: 'pickCharm', offer: 0, line: { axis: 'row', index: 0 } }).state;
    expect(act(picked, place).state.hand).toEqual(expected);

    for (const failReason of ['gate', 'stuck'] as const) {
      const continued = act({ ...base, status: 'failed', failReason }, { type: 'continue' }).state;
      expect(act(continued, place).state.hand).toEqual(expected);
    }
  });

  it('draws every piece at a similar rate', () => {
    const counts = Array<number>(PIECES.length).fill(0);
    for (let i = 0; i < 16000; i++) counts[randomInt(5, 'piece', i, PIECES.length)]++;
    for (const count of counts) expect(Math.abs(count - 1000)).toBeLessThan(150);
  });
});
