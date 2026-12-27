import { describe, expect, it } from 'vitest';
import { peekNextHand } from '../src/core';
import type { CharmId, GameState, Line, Rules } from '../src/core';
import { act, board, dot, draw, ofType } from './helpers';

const row = (index: number): Line => ({ axis: 'row', index });
const col = (index: number): Line => ({ axis: 'col', index });

/** A board one dot at (2,4) away from clearing row 2, with spirits next to that row. */
const ONE_ROW = ['b....', '.b...', '####.', '...b.', '.....'];
/** A dot at (2,4) clears row 2 and column 4. */
const CROSS = ['b...#', '.b..#', '####.', '...b#', '....#'];

function withCharm(grid: string[], id: CharmId, line: Line | null, rules: Partial<Rules> = {}, state: Partial<GameState> = {}) {
  return board(grid, {
    rules: { charmMode: line ? 'line' : 'equipped', ...rules },
    state: { charms: [{ id, line }], ...state },
  });
}

describe('line mode', () => {
  it('fires only when its own line clears', () => {
    for (const other of [row(1), row(3), col(2), col(4)]) {
      const { state, events } = act(withCharm(ONE_ROW, 'wealth', other), dot(2, 4));
      expect(state.coins).toBe(0);
      expect(ofType(events, 'charmFired')).toEqual([]);
    }
    const { state, events } = act(withCharm(ONE_ROW, 'wealth', row(2)), dot(2, 4));
    expect(state.coins).toBe(2);
    expect(ofType(events, 'charmFired')).toEqual([{ type: 'charmFired', index: 0, charm: 'wealth', line: row(2) }]);
  });

  it('love freezes spirits in the lines next to it for two turns', () => {
    const { state, events } = act(withCharm(ONE_ROW, 'love', row(2)), dot(2, 4));
    expect(ofType(events, 'spiritFrozen').map((e) => e.id)).toEqual([2, 3]);
    // One of the two turns has already passed in this step.
    expect(state.spirits.map((s) => s.frozen)).toEqual([0, 1, 1]);
    const next = act(state, dot(4, 4, 1)).state;
    expect(next.spirits.map((s) => [s.frozen, s.timer])).toEqual([[0, 2], [0, 2], [0, 2]]);
  });

  it('love on a column freezes the columns beside it', () => {
    const grid = ['.b#..', '..#b.', 'b....', '..#..', '..#..'];
    const { events } = act(withCharm(grid, 'love', col(2)), dot(2, 2));
    expect(ofType(events, 'spiritFrozen').map((e) => e.id)).toEqual([1, 2]);
  });

  it('study reveals the next hand until it arrives', () => {
    let s = act(withCharm(ONE_ROW, 'study', row(2)), dot(2, 4)).state;
    const revealed = peekNextHand(s);
    expect(revealed).toHaveLength(3);
    s = act(s, dot(4, 4, 1)).state;
    expect(peekNextHand(s)).toEqual(revealed);
    s = act(s, dot(4, 2, 2)).state;
    expect(s.hand).toEqual(revealed);
    expect(peekNextHand(s)).toBeNull();
  });

  it('health adds a shield up to the maximum', () => {
    expect(act(withCharm(ONE_ROW, 'health', row(2)), dot(2, 4)).state.shield).toBe(1);
    expect(act(withCharm(ONE_ROW, 'health', row(2), {}, { shield: 1 }), dot(2, 4)).state.shield).toBe(1);
    expect(act(withCharm(ONE_ROW, 'health', row(2), { shieldMax: 2 }, { shield: 1 }), dot(2, 4)).state.shield).toBe(2);
  });

  it('ward banishes touching spirits only when two or more lines clear', () => {
    const single = act(withCharm(ONE_ROW, 'ward', row(2)), dot(2, 4));
    expect(single.state.spirits).toHaveLength(3);
    expect(ofType(single.events, 'charmFired')).toEqual([]);

    const { state, events } = act(withCharm(CROSS, 'ward', row(2)), dot(2, 4));
    expect(state.spirits.map((s) => s.id)).toEqual([1]);
    expect(state.banished).toBe(2);
    expect(ofType(events, 'spiritBanished').map((e) => e.reason)).toEqual(['charm', 'charm']);

    // Attached to the column instead, it reaches only column 3.
    expect(act(withCharm(CROSS, 'ward', col(4)), dot(2, 4)).state.spirits.map((s) => s.id)).toEqual([1, 2]);
  });

  it('fires in the order gained, after the lines banished their spirits', () => {
    const s = withCharm(['.....', '.b...', '#b##.', '....#', '....#'], 'ward', row(2));
    s.blocks[0][4] = s.blocks[1][4] = 'x';
    s.charms.push({ id: 'love', line: col(4) }, { id: 'wealth', line: row(0) });
    const { events } = act(s, dot(2, 4));
    expect(events.map((e) => (e.type === 'spiritBanished' ? e.reason : e.type)).slice(0, 6)).toEqual([
      'piecePlaced',
      'linesCleared',
      'line',
      'charmFired',
      'charm',
      'charmFired',
    ]);
    expect(ofType(events, 'charmFired').map((e) => e.charm)).toEqual(['ward', 'love']);
  });

  it('also fires from the trap', () => {
    const s = withCharm(['.f...', '#.###', '.....', '.....', '.....'], 'wealth', row(1));
    expect(act(s, dot(4, 4)).state.coins).toBe(2);
  });
});

describe('equipped mode', () => {
  it('fires each charm once per clear event, whichever line it was', () => {
    for (const grid of [ONE_ROW, CROSS]) {
      const s = withCharm(grid, 'wealth', null);
      s.charms.push({ id: 'health', line: null }, { id: 'study', line: null }, { id: 'wealth', line: null });
      const { state, events } = act(s, dot(2, 4));
      expect(state).toMatchObject({ coins: 4, shield: 1, peek: true });
      expect(ofType(events, 'charmFired')).toHaveLength(4);
    }
  });

  it('love reaches the neighbours of every cleared line', () => {
    const { events } = act(withCharm(ONE_ROW, 'love', null), dot(2, 4));
    expect(ofType(events, 'spiritFrozen').map((e) => e.id)).toEqual([2, 3]);
  });

  it('ward reaches the neighbours of every cleared line, and needs two lines', () => {
    expect(act(withCharm(ONE_ROW, 'ward', null), dot(2, 4)).state.spirits).toHaveLength(3);
    const grid = ['...b#', '.b..#', '####.', '....#', 'b...#'];
    const { state } = act(withCharm(grid, 'ward', null), dot(2, 4));
    expect(state.spirits.map((s) => s.id)).toEqual([3]);
    expect(draw(state)[4]).toBe('b....');
  });
});
