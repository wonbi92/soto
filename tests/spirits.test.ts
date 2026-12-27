import { describe, expect, it } from 'vitest';
import { step, upcomingSpawns } from '../src/core';
import type { Watch } from '../src/core';
import { act, board, dot, draw, ofType } from './helpers';

describe('spirit movement', () => {
  it('basic moves every second turn, fast every turn', () => {
    let s = board(['b.f..', '.....', '.....', '.....', '.....']);
    s = act(s, dot(4, 4, 0)).state;
    expect(draw(s)).toEqual(['b....', '..f..', '.....', '.....', '....#']);
    expect(s.spirits[0].timer).toBe(1);
    s = act(s, dot(4, 3, 1)).state;
    expect(draw(s)).toEqual(['.....', 'b....', '..f..', '.....', '...##']);
    expect(s.spirits[0].timer).toBe(2);
  });

  it('applies speedBonus with a floor of 1', () => {
    const s = board(['b.f..', '.....', '.....', '.....', '.....'], { rules: { speedBonus: -5 } });
    expect(draw(act(s, dot(4, 4)).state).slice(0, 2)).toEqual(['.....', 'b.f..']);
  });

  it('moves the spirit nearest the gate first, so a column advances together', () => {
    const s = board(['f....', 'f....', '.....', '.....', '.....']);
    expect(draw(act(s, dot(4, 4)).state).slice(0, 3)).toEqual(['.....', 'f....', 'f....']);
  });

  it('retries next turn when another spirit is below', () => {
    const s = board(['b....', 'b....', '.....', '.....', '.....']);
    s.spirits[0].timer = 1;
    const { state } = act(s, dot(4, 4));
    expect(state.spirits[0]).toMatchObject({ row: 0, timer: 1 });
    expect(draw(act(state, dot(4, 3, 1)).state).slice(0, 3)).toEqual(['.....', 'b....', 'b....']);
  });

  it('frozen spirits skip turns without running their timer', () => {
    const s = board(['f....', '.....', '.....', '.....', '.....']);
    s.spirits[0].frozen = 2;
    let r = act(s, dot(4, 4, 0));
    r = act(r.state, dot(4, 3, 1));
    expect(r.state.spirits[0]).toMatchObject({ row: 0, frozen: 0, timer: 1 });
    expect(act(r.state, dot(4, 2, 2)).state.spirits[0].row).toBe(1);
  });
});

describe('spiritVsBlock', () => {
  const grid = ['.f...', '.#...', '.....', '.....', '.....'];

  it('break: destroys the block, moves and charges the gauge', () => {
    const { state, events } = act(board(grid), dot(4, 4));
    expect(draw(state).slice(0, 2)).toEqual(['.....', '.f...']);
    expect(state.gauge).toBe(1);
    expect(ofType(events, 'blockBroken')).toEqual([{ type: 'blockBroken', row: 1, col: 1, by: 1 }]);
  });

  it('break: the gauge stops at its maximum, and stays 0 when switched off', () => {
    expect(act(board(grid, { state: { gauge: 3 } }), dot(4, 4)).state.gauge).toBe(3);
    expect(act(board(grid, { rules: { gauge: false } }), dot(4, 4)).state.gauge).toBe(0);
  });

  it('wait: stays and tries again next turn', () => {
    const { state } = act(board(grid, { rules: { spiritVsBlock: 'wait' } }), dot(4, 4));
    expect(draw(state).slice(0, 2)).toEqual(grid.slice(0, 2));
    expect(state.spirits[0].timer).toBe(1);
    expect(state.gauge).toBe(0);
  });

  it('sidestep: left first, then right, otherwise waits', () => {
    const go = (top: string, below: string) =>
      draw(
        act(board([top, below, '.....', '.....', '.....'], { rules: { spiritVsBlock: 'sidestep' } }), dot(4, 4)).state,
      )[0];
    expect(go('.f...', '.#...')).toBe('f....');
    expect(go('.f...', '##...')).toBe('..f..');
    expect(go('#f...', '.#...')).toBe('#.f..');
    expect(go('.f...', '###..')).toBe('.f...');
    expect(go('f....', '#....')).toBe('.f...');
  });
});

describe('trap', () => {
  const grid = ['.f...', '#.###', '.....', '.....', '.....'];

  it('clears a line the moment a spirit fills it', () => {
    const { state, events } = act(board(grid), dot(4, 4));
    expect(state.spirits).toEqual([]);
    expect(state.banished).toBe(1);
    expect(draw(state)[1]).toBe('.....');
    expect(ofType(events, 'linesCleared')).toMatchObject([{ source: 'trap', lines: [{ axis: 'row', index: 1 }] }]);
  });

  it('leaves the line when switched off', () => {
    const { state } = act(board(grid, { rules: { trap: false } }), dot(4, 4));
    expect(draw(state)[1]).toBe('#f###');
    expect(state.banished).toBe(0);
  });
});

describe('gate', () => {
  const grid = ['.....', '.....', '.....', '.....', 'f....'];

  it('fails and leaves the spirit in place', () => {
    const { state, events } = act(board(grid), dot(0, 4));
    expect(state.status).toBe('failed');
    expect(state.failReason).toBe('gate');
    expect(draw(state)[4]).toBe('f....');
    expect(events.at(-1)).toEqual({ type: 'failed', reason: 'gate', spirits: [1] });
  });

  it('a shield banishes one spirit and counts towards the target', () => {
    const { state, events } = act(board(grid, { state: { shield: 1 } }), dot(0, 4));
    expect(state).toMatchObject({ status: 'playing', shield: 0, banished: 1, spirits: [] });
    expect(ofType(events, 'spiritBanished')[0].reason).toBe('shield');
  });

  it('one shield does not stop two spirits', () => {
    const s = board(['.....', '.....', '.....', '.....', 'f.f..'], { state: { shield: 1 } });
    const { state } = act(s, dot(0, 4));
    expect(state).toMatchObject({ status: 'failed', shield: 0, banished: 1 });
    expect(state.spirits.map((sp) => sp.id)).toEqual([2]);
  });
});

describe('spawns', () => {
  const watch: Watch = {
    target: 99,
    period: 3,
    spawns: [
      { at: 0, col: 1, kind: 'basic' },
      { at: 2, col: 3, kind: 'fast' },
    ],
  };
  const EMPTY = ['.....', '.....', '.....', '.....', '.....'];

  it('previews the table and spawns exactly what was previewed, repeating it', () => {
    let s = board(['.....', ...EMPTY, ...EMPTY], { night: { watches: [watch] } });
    const preview = upcomingSpawns(s, 4);
    expect(preview).toEqual([
      { inTurns: 1, col: 1, kind: 'basic' },
      { inTurns: 3, col: 3, kind: 'fast' },
      { inTurns: 4, col: 1, kind: 'basic' },
      { inTurns: 6, col: 3, kind: 'fast' },
    ]);
    const seen: unknown[] = [];
    for (let turn = 1; turn <= 6; turn++) {
      s.hand = ['dot', 'dot', 'dot'];
      const r = act(s, dot(10, turn % 5 === 0 ? 0 : turn % 4));
      for (const e of ofType(r.events, 'spiritSpawned')) seen.push({ inTurns: turn, col: e.col, kind: e.kind });
      s = r.state;
      s.blocks = s.blocks.map((row) => row.map(() => null));
    }
    expect(seen).toEqual(preview);
  });

  it('breaks a block on the spawn cell and charges the gauge', () => {
    const { state } = act(board(['.#...', ...EMPTY.slice(1)], { night: { watches: [watch] } }), dot(4, 4));
    expect(draw(state)[0]).toBe('.b...');
    expect(state.gauge).toBe(1);
  });

  it('waits a turn when a spirit stands on the spawn cell', () => {
    const s = board(['.b...', ...EMPTY.slice(1)], { night: { watches: [watch] } });
    const first = act(s, dot(4, 4));
    expect(ofType(first.events, 'spawnDelayed')).toHaveLength(1);
    expect(first.state.spirits).toHaveLength(1);
    expect(upcomingSpawns(first.state, 2)).toEqual([
      { inTurns: 1, col: 1, kind: 'basic' },
      { inTurns: 2, col: 3, kind: 'fast' },
    ]);
    const second = step(first.state, dot(4, 3, 1)).state;
    expect(draw(second).slice(0, 2)).toEqual(['.b...', '.b...']);
    expect(second.delayedSpawns).toEqual([]);
  });

  it('wraps spawn columns on a board narrower than the night expects', () => {
    const night = { watches: [{ ...watch, spawns: [{ at: 0, col: 7, kind: 'basic' }] }] };
    const { state } = act(board(EMPTY, { night }), dot(4, 4));
    expect(state.spirits[0].col).toBe(2);
  });
});
