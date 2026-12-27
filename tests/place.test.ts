import { describe, expect, it } from 'vitest';
import { step, previewClear, validPlacements, canPlace } from '../src/core';
import type { Action } from '../src/core';
import { act, board, dot, draw, ofType } from './helpers';

const EMPTY = ['.....', '.....', '.....', '.....', '.....'];

describe('placing', () => {
  it('fills the cells of the piece from its top-left and empties the slot', () => {
    const s = board(EMPTY, { state: { hand: ['corner-br', 'dot', 'dot'] } });
    const { state, events } = act(s, { type: 'place', slot: 0, row: 1, col: 1 });
    expect(draw(state)).toEqual(['.....', '..#..', '.##..', '.....', '.....']);
    expect(state.hand).toEqual([null, 'dot', 'dot']);
    expect(state.turn).toBe(1);
    expect(events[0]).toMatchObject({ type: 'piecePlaced', slot: 0, piece: 'corner-br' });
  });

  it('refills only when all three slots are empty', () => {
    let s = board(EMPTY);
    s = act(s, dot(0, 0, 0)).state;
    s = act(s, dot(0, 1, 1)).state;
    expect(s.hand).toEqual([null, null, 'dot']);
    const { state, events } = act(s, dot(0, 2, 2));
    expect(state.hand.every((p) => p !== null)).toBe(true);
    expect(ofType(events, 'handRefilled')).toEqual([{ type: 'handRefilled', hand: state.hand }]);
  });

  it('refuses blocks, spirits and cells outside the board', () => {
    const s = board(['#b...', '.....', '.....', '.....', '.....'], { state: { hand: ['dot', 'bar2-h', null] } });
    expect(canPlace(s, 0, 0, 0)).toBe(false);
    expect(canPlace(s, 0, 0, 1)).toBe(false);
    expect(canPlace(s, 0, 0, 2)).toBe(true);
    expect(canPlace(s, 1, 0, 4)).toBe(false);
    expect(canPlace(s, 0, -1, 0)).toBe(false);
    expect(canPlace(s, 2, 2, 2)).toBe(false);
    expect(validPlacements(s).map((l) => l.length)).toEqual([23, 18, 0]);
  });

  it('never throws or changes anything on an illegal action', () => {
    const s = board(['#....', '.....', '.....', '.....', '.....'], { state: { hand: ['dot', null, 'dot'] } });
    const before = JSON.stringify(s);
    const cases: [unknown, string][] = [
      [dot(0, 0), 'cannot_place'],
      [dot(1.5, 0), 'cannot_place'],
      [dot(NaN, 99), 'cannot_place'],
      [dot(1, 1, 1), 'empty_slot'],
      [{ type: 'place', slot: 7, row: 0, col: 1 }, 'bad_slot'],
      [{ type: 'pickCharm', offer: 0 }, 'wrong_status'],
      [{ type: 'reroll' }, 'wrong_status'],
      [{ type: 'continue' }, 'wrong_status'],
      [{ type: 'undo' }, 'nothing_to_undo'],
      [{ type: 'useGauge', axis: 'row', index: 0 }, 'gauge_not_full'],
      [{ type: 'nope' }, 'unknown_action'],
      [null, 'unknown_action'],
    ];
    for (const [action, error] of cases) {
      const result = step(s, action as Action);
      expect(result.error).toBe(error);
      expect(result.events).toEqual([]);
      expect(result.state).toBe(s);
    }
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('clearing', () => {
  it('clears rows and columns together without dropping blocks', () => {
    const s = board(['#.#..', '..#..', '##.##', '..#..', '..#..']);
    expect(previewClear(s, 0, 2, 2)).toEqual([
      { axis: 'row', index: 2 },
      { axis: 'col', index: 2 },
    ]);
    const { state, events } = act(s, dot(2, 2));
    expect(draw(state)).toEqual(['#....', '.....', '.....', '.....', '.....']);
    const [clear] = ofType(events, 'linesCleared');
    expect(clear.source).toBe('place');
    expect(clear.cells).toHaveLength(9);
  });

  it('counts a spirit cell as filled and banishes the spirit', () => {
    const s = board(['.....', '.....', '#b##.', '.....', '.....']);
    const { state, events } = act(s, dot(2, 4));
    expect(state.spirits).toEqual([]);
    expect(state.banished).toBe(1);
    expect(ofType(events, 'spiritBanished')).toMatchObject([{ id: 1, reason: 'line', row: 2, col: 1 }]);
    expect(draw(state)).toEqual(EMPTY);
  });

  it('with the trap off, clears only lines the piece touches', () => {
    const grid = ['#####', '.....', '.....', '.....', '####.'];
    expect(draw(act(board(grid, { rules: { trap: false } }), dot(4, 4)).state)).toEqual(['#####', ...EMPTY.slice(1)]);
    expect(draw(act(board(grid), dot(4, 4)).state)).toEqual(EMPTY);
  });
});
