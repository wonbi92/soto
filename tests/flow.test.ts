import { describe, expect, it } from 'vitest';
import { CONTENT, SAMPLE_NIGHTS } from '../src/content';
import { REROLL_COST, createGame, legalActionTypes, openCharmLines, step, validateNight, watchTarget } from '../src/core';
import type { GameState, Night, Rules } from '../src/core';
import { act, board, dot, draw, ofType, quietWatch, testNight } from './helpers';

const EMPTY = ['.....', '.....', '.....', '.....', '.....'];
const twoWatches = { watches: [quietWatch(1), quietWatch(1)] };
/** One dot at (2,4) banishes a spirit; another waits on top. */
const READY = ['b....', '.....', '#b##.', '.....', '.....'];

const toPicking = (night: Partial<Night> = {}, rules: Partial<Rules> = {}, state: Partial<GameState> = {}) =>
  act(board(READY, { night: { ...twoWatches, ...night }, rules, state }), dot(2, 4));

describe('watches and picking', () => {
  it('meeting a target moves on, keeps spirits and offers three different charms', () => {
    const { state, events } = toPicking();
    expect(state).toMatchObject({ status: 'picking', watch: 1, watchTurn: 0, banished: 0, banishedTotal: 1 });
    expect(state.spirits).toHaveLength(1);
    expect(new Set(state.offers).size).toBe(3);
    expect(events.map((e) => e.type).slice(-2)).toEqual(['watchAdvanced', 'charmsOffered']);
    expect(step(state, dot(4, 4, 1)).error).toBe('wrong_status');
    expect(legalActionTypes(state)).toEqual(['pickCharm']);
  });

  it('offers what there is when the pool is small, and skips picking when it is empty', () => {
    expect([...toPicking({ charms: ['love', 'ward', 'love'] }).state.offers].sort()).toEqual(['love', 'ward']);
    expect(toPicking({ charms: [] }).state).toMatchObject({ status: 'playing', watch: 1, offers: [] });
  });

  it('drops the spawns left over once the target is met', () => {
    const night = { watches: [{ target: 1, period: 1, spawns: [{ at: 0, col: 4, kind: 'basic' }] }, quietWatch()] };
    const { state, events } = toPicking(night, {}, { delayedSpawns: [{ col: 3, kind: 'basic' }] });
    expect(ofType(events, 'spiritSpawned')).toEqual([]);
    expect(state.delayedSpawns).toEqual([]);
  });

  it('attaches the charm to a free line without passing a turn', () => {
    const { state } = toPicking();
    const line = { axis: 'col', index: 3 } as const;
    const pick = (l?: unknown) => step(state, { type: 'pickCharm', offer: 1, line: l as typeof line });
    expect(pick().error).toBe('line_required');
    expect(pick({ axis: 'row', index: 5 }).error).toBe('bad_line');
    expect(pick({ axis: 'diagonal', index: 0 }).error).toBe('bad_line');
    expect(step(state, { type: 'pickCharm', offer: 3, line }).error).toBe('bad_offer');
    const next = act(state, { type: 'pickCharm', offer: 1, line }).state;
    expect(next).toMatchObject({ status: 'playing', offers: [], turn: 1, watchTurn: 0 });
    expect(next.charms).toEqual([{ id: state.offers[1], line }]);
    expect(next.spirits).toEqual(state.spirits);
    expect(openCharmLines(next)).toHaveLength(9);
  });

  it('refuses a line that already has a charm', () => {
    const line = { axis: 'row', index: 0 } as const;
    const { state } = toPicking({}, {}, { charms: [{ id: 'love', line }] });
    expect(step(state, { type: 'pickCharm', offer: 0, line }).error).toBe('line_taken');
  });

  it('needs no line in equipped mode', () => {
    const { state } = toPicking({}, { charmMode: 'equipped' });
    expect(act(state, { type: 'pickCharm', offer: 0 }).state.charms).toEqual([{ id: state.offers[0], line: null }]);
  });

  it('rerolls for coins', () => {
    const { state } = toPicking({}, {}, { coins: 4 });
    expect(legalActionTypes(state)).toEqual(['pickCharm', 'reroll']);
    const next = act(state, { type: 'reroll' }).state;
    expect(next).toMatchObject({ status: 'picking', coins: 4 - REROLL_COST, charmDraws: 6 });
    expect(new Set(next.offers).size).toBe(3);
    expect(step(next, { type: 'reroll' }).error).toBe('not_enough_coins');
  });

  it('wins at once on the last target, before spirits move', () => {
    const grid = ['.....', '.....', '#b##.', '.....', 'f....'];
    const { state, events } = act(board(grid, { night: { watches: [quietWatch(1)] } }), dot(2, 4));
    expect(state.status).toBe('won');
    expect(events.at(-1)).toEqual({ type: 'won' });
    expect(state.spirits[0].timer).toBe(1);
    expect(legalActionTypes(state)).toEqual([]);
    expect(step(state, dot(0, 0, 1)).error).toBe('wrong_status');
  });

  it('wins through the trap or the shield during the spirits’ turn', () => {
    const night = { watches: [quietWatch(1)] };
    expect(act(board(['.f...', '#.###', ...EMPTY.slice(2)], { night }), dot(4, 4)).state.status).toBe('won');
    const gate = board([...EMPTY.slice(1), 'f....'], { night, state: { shield: 1 } });
    expect(act(gate, dot(0, 4)).state.status).toBe('won');
  });

  it('scales targets', () => {
    const target = (targetScale: number) => watchTarget(createGame(SAMPLE_NIGHTS[1], { targetScale }, CONTENT));
    expect([0, 0.5, 1, 2].map(target)).toEqual([1, 2, 3, 6]);
  });
});

describe('gauge', () => {
  const full = { gauge: 3 };

  it('clears any one line without a turn passing, banishing and firing charms', () => {
    const line = { axis: 'row', index: 2 } as const;
    const s = board(['f....', '.....', '#b...', '.....', '.....'], { state: { ...full, charms: [{ id: 'wealth', line }] } });
    const { state, events } = act(s, { type: 'useGauge', ...line });
    expect(state).toMatchObject({ gauge: 0, turn: 0, coins: 2, banished: 1 });
    expect(draw(state)[0]).toBe('f....');
    expect(ofType(events, 'linesCleared')).toMatchObject([{ source: 'gauge', lines: [line] }]);
  });

  it('refuses when off, not full, off the board or on an empty line', () => {
    const use = (s: GameState, index = 0) => step(s, { type: 'useGauge', axis: 'row', index }).error;
    const grid = ['#....', ...EMPTY.slice(1)];
    expect(use(board(grid, { rules: { gauge: false }, state: full }))).toBe('gauge_off');
    expect(use(board(grid, { state: { gauge: 2 } }))).toBe('gauge_not_full');
    expect(use(board(grid, { state: full }), 5)).toBe('bad_line');
    expect(use(board(grid, { state: full }), 1)).toBe('line_empty');
  });

  it('can meet a target', () => {
    const s = board(READY, { night: twoWatches, state: full });
    expect(act(s, { type: 'useGauge', axis: 'row', index: 2 }).state.status).toBe('picking');
  });
});

describe('stuck', () => {
  /** After a dot at (0,0) no bar5 fits; no line is full. */
  const grid = ['.#...', '#.#..', '.#.#.', '..#.#', '...#.'];
  const hand = ['dot', 'bar5-h', 'bar5-v'];

  it('fails when nothing in hand fits', () => {
    const { state } = act(board(grid, { state: { hand } }), dot(0, 0));
    expect(state).toMatchObject({ status: 'failed', failReason: 'stuck' });
    expect(legalActionTypes(state)).toEqual(['continue']);
  });

  it('does not fail while the gauge is full, but does once it is spent in vain', () => {
    const { state } = act(board(grid, { state: { hand, gauge: 3 } }), dot(0, 0));
    expect(state.status).toBe('playing');
    expect(legalActionTypes(state)).toEqual(['useGauge', 'undo']);
    expect(act(state, { type: 'useGauge', axis: 'row', index: 1 }).state.status).toBe('playing');
    const boxed = { ...state, hand: [null, 'bar5-v', null] };
    expect(act(boxed, { type: 'useGauge', axis: 'row', index: 1 }).state.failReason).toBe('stuck');
  });

  it('a full gauge does not help when the gauge is switched off', () => {
    const s = board(grid, { rules: { gauge: false }, state: { hand, gauge: 3 } });
    expect(act(s, dot(0, 0)).state.failReason).toBe('stuck');
  });

  it('is checked after picking a charm too', () => {
    const s = board(['b.#..', '#b###', '.#...', '..#..', '...#.'], {
      state: { status: 'picking', offers: ['love'], hand: [null, 'bar5-h', 'bar5-v'] },
    });
    s.blocks[4][4] = 'x';
    const { state } = act(s, { type: 'pickCharm', offer: 0, line: { axis: 'row', index: 0 } });
    expect(state.failReason).toBe('stuck');
  });
});

describe('continue', () => {
  it('after a gate failure pushes spirits up three rows, stopping at other spirits, and fills the gauge', () => {
    const grid = ['.....', '.....', '..#..', 'b....', '..b..', '.b...', 'fbb.f'];
    // Column 0: row 3 is outside the bottom three rows, so it stays and blocks the row-6 spirit.
    const failed = act(board(grid), dot(0, 4)).state;
    expect(failed.failReason).toBe('gate');
    const { state, events } = act(failed, { type: 'continue' });
    expect(draw(state)).toEqual(['....#', '..b..', '.b...', 'bbb.f', 'f....', '.....', '.....']);
    expect(state).toMatchObject({ status: 'playing', failReason: null, gauge: 3, continues: 1, undo: null });
    expect(state.hand).toEqual(failed.hand);
    expect(ofType(events, 'linesCleared')).toEqual([]);
  });

  it('leaves the gauge alone when it is switched off', () => {
    const s = board(['.....', '.....', '.....', '.....', 'f....'], { rules: { gauge: false } });
    expect(act(act(s, dot(0, 4)).state, { type: 'continue' }).state.gauge).toBe(0);
  });

  it('refills the hand if the failing piece was the last one', () => {
    const s = board(['.....', '.....', '.....', '.....', 'f....'], { state: { hand: ['dot', null, null] } });
    const failed = act(s, dot(0, 4)).state;
    expect(failed.hand).toEqual([null, null, null]);
    const { state } = act(failed, { type: 'continue' });
    expect(state.hand.every((p) => p !== null)).toBe(true);
    expect(state.pieceDraws).toBe(failed.pieceDraws + 3);
  });

  it('after getting stuck clears the two lines with the most blocks as one event', () => {
    const grid = ['.#..#', '#.##.', '.#.#.', '#.#.#', '.#.#.'];
    const s = board(grid, { state: { hand: ['dot', 'bar5-h', 'bar5-v'], charms: [{ id: 'wealth', line: { axis: 'row', index: 1 } }] } });
    const failed = act(s, dot(0, 0)).state;
    expect(failed.failReason).toBe('stuck');
    const { state, events } = act(failed, { type: 'continue' });
    expect(ofType(events, 'linesCleared')).toMatchObject([
      { source: 'continue', lines: [{ axis: 'row', index: 0 }, { axis: 'row', index: 1 }] },
    ]);
    expect(state).toMatchObject({ status: 'playing', gauge: 3, coins: 2 });
    expect(state.hand).toEqual(failed.hand);
  });
});

describe('undo', () => {
  it('restores the state before the last placement, once', () => {
    const s = board(['f....', '.#...', ...EMPTY.slice(2)]);
    const placed = act(s, dot(3, 3)).state;
    const back = act(placed, { type: 'undo' }).state;
    expect(back).toEqual({ ...s, undosLeft: 0 });
    expect(step(back, { type: 'undo' }).error).toBe('nothing_to_undo');
    expect(step(act(back, dot(3, 3)).state, { type: 'undo' }).error).toBeDefined();
  });

  it('goes back only one move even with more undos', () => {
    let s = board(EMPTY, { rules: { freeUndos: 5 } });
    const one = act(s, dot(0, 0, 0)).state;
    s = act(act(one, dot(1, 1, 1)).state, { type: 'undo' }).state;
    expect(draw(s)).toEqual(draw(one));
    expect(step(s, { type: 'undo' }).error).toBe('nothing_to_undo');
  });

  it('restores a used gauge', () => {
    const s = board(['#....', ...EMPTY.slice(1)], { state: { gauge: 3 } });
    const used = act(s, { type: 'useGauge', axis: 'row', index: 0 }).state;
    expect(act(used, { type: 'undo' }).state).toEqual({ ...s, undosLeft: 0 });
  });

  it('cannot cross picking a charm, failing or continuing', () => {
    const { state } = toPicking();
    expect(step(state, { type: 'undo' }).error).toBe('wrong_status');
    const picked = act(state, { type: 'pickCharm', offer: 0, line: { axis: 'row', index: 0 } }).state;
    expect(step(picked, { type: 'undo' }).error).toBe('nothing_to_undo');

    const failed = act(board([...EMPTY.slice(1), 'f....']), dot(0, 4)).state;
    expect(step(failed, { type: 'undo' }).error).toBe('wrong_status');
    expect(step(act(failed, { type: 'continue' }).state, { type: 'undo' }).error).toBe('nothing_to_undo');
  });
});

describe('createGame', () => {
  it('layers rules: defaults, night, override; and clamps them', () => {
    const night = testNight({ rules: { rows: 7, trap: false } });
    expect(createGame(night, { trap: true, cols: undefined }, CONTENT).rules).toMatchObject({ rows: 7, cols: 8, trap: true });
    expect(createGame(night, { rows: 1, gaugeMax: 0 }, CONTENT).rules).toMatchObject({ rows: 5, gaugeMax: 1 });
  });

  it('places starting blocks, dropping those off a smaller board', () => {
    const night = testNight({ blocks: [[9, 7], [4, 4]] });
    const count = (rules: Partial<Rules>) =>
      createGame(night, rules, CONTENT).blocks.flat().filter((b) => b !== null).length;
    expect(count({})).toBe(2);
    expect(count({ rows: 6 })).toBe(1);
  });

  it('accepts the sample nights and rejects broken data', () => {
    for (const night of SAMPLE_NIGHTS) expect(validateNight(night, CONTENT)).toEqual([]);
    const bad = testNight({ pieces: ['nope'], charms: ['nope'], watches: [{ target: 0, period: 2, spawns: [{ at: 2, col: 9, kind: 'nope' }] }] });
    expect(validateNight(bad, CONTENT)).toHaveLength(6);
    expect(() => createGame(bad, {}, CONTENT)).toThrow(/nope/);
  });
});
