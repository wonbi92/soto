import { expect } from 'vitest';
import { CONTENT, PIECES } from '../src/content';
import { createGame, spiritPeriod, step } from '../src/core';
import type { Action, GameEvent, GameState, Night, Rules, Watch } from '../src/core';

/** A watch whose only spawn is far away, so it stays out of the way. */
export const quietWatch = (target = 99): Watch => ({
  target,
  period: 1000,
  spawns: [{ at: 999, col: 0, kind: 'basic' }],
});

export function testNight(parts: Partial<Night> = {}): Night {
  return {
    id: 'test',
    name: 'test',
    seed: 1,
    blocks: [],
    pieces: PIECES.map((p) => p.id),
    charms: ['love', 'wealth', 'study', 'health', 'ward'],
    watches: [quietWatch()],
    ...parts,
  };
}

/**
 * Builds a playing state from a grid: `.` empty, `#` block, `b` basic spirit, `f` fast spirit.
 * Spirits get ids 1, 2, … in reading order and a full timer.
 */
export function board(
  grid: string[],
  options: { rules?: Partial<Rules>; night?: Partial<Night>; state?: Partial<GameState> } = {},
): GameState {
  const rules = { ...options.rules, rows: grid.length, cols: grid[0].length };
  const s = createGame(testNight(options.night), rules, CONTENT);
  s.hand = ['dot', 'dot', 'dot'];
  grid.forEach((line, row) =>
    [...line].forEach((ch, col) => {
      if (ch === '#') s.blocks[row][col] = 'x';
      if (ch === 'b' || ch === 'f') {
        const kind = ch === 'b' ? 'basic' : 'fast';
        s.spirits.push({ id: s.nextSpiritId++, kind, row, col, timer: spiritPeriod(s, kind), frozen: 0 });
      }
    }),
  );
  return Object.assign(s, options.state);
}

/** Draws a state back as a grid, the inverse of `board`. */
export function draw(s: GameState): string[] {
  const grid = s.blocks.map((row) => row.map((b): string => (b === null ? '.' : '#')));
  for (const sp of s.spirits) {
    expect(grid[sp.row][sp.col], 'a cell holds a block or a spirit, not both').toBe('.');
    grid[sp.row][sp.col] = sp.kind[0];
  }
  return grid.map((row) => row.join(''));
}

/** Applies an action that must be legal. */
export function act(s: GameState, action: Action): { state: GameState; events: GameEvent[] } {
  const result = step(s, action);
  expect(result.error).toBeUndefined();
  return result;
}

export const dot = (row: number, col: number, slot: 0 | 1 | 2 = 0): Action => ({ type: 'place', slot, row, col });

export const ofType = <T extends GameEvent['type']>(events: GameEvent[], type: T) =>
  events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);
