import { describe, expect, it } from 'vitest';
import { LEVELS, STRONG } from '../src/content';
import { createGame, replay, seeded, step, type GameEvent, type GameState, type LevelDef } from '../src/core';
import { bold, exhaust, random, safe, solve } from '../scripts/bot';

const level = (rows: string[], lanes: string[]): LevelDef => ({ id: 0, rows, lanes });
const game = (rows: string[], lanes: string[], options = {}) => createGame(level(rows, lanes), options);
function taps(s: GameState, ...lanes: number[]): { state: GameState; events: GameEvent[] } {
  let events: GameEvent[] = [];
  for (const lane of lanes) ({ state: s, events } = step(s, { type: 'tap', lane }));
  return { state: s, events };
}
const kinds = (events: GameEvent[]) => events.map((e) => e.type);
const only = <T extends GameEvent['type']>(events: GameEvent[], type: T) => events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);

describe('removing tags', () => {
  it('goes on to newly exposed tags until the share is spent, then frees the slot', () => {
    const { state, events } = taps(game(['000', '000', '000'], ['0:9', '', '']), 0);
    expect(only(events, 'hit')).toHaveLength(9);
    expect(state.status).toBe('won');
    expect(state.slots.every((s) => s === null)).toBe(true);
  });
  it('never takes a covered tag', () => {
    const { state, events } = taps(game(['111', '101', '111'], ['0:1', '1:8', '']), 0);
    expect(kinds(events)).toEqual(['stick', 'wait']);
    expect(state.tags[4]).toBe(0);
    expect(state.slots[0]).toMatchObject({ kind: 0, left: 1 });
  });
  it('stops when its share is spent', () => {
    const { state } = taps(game(['0000'], ['0:3', '0:1', '']), 0);
    expect(state.tags.filter((t) => t !== null)).toHaveLength(1);
    expect(state.slots.every((s) => s === null)).toBe(true);
  });
  it('refuses an empty lane and changes nothing', () => {
    const s = game(['0'], ['0:1', '', '']);
    expect(step(s, { type: 'tap', lane: 1 })).toEqual({ state: s, events: [], error: 'empty' });
  });
});

describe('fire', () => {
  it('a waiting talisman catches fire when another opens its path, and burns what touches', () => {
    const { state, events } = taps(game(['11111', '11021', '11111'], ['0:1', '1:13', '2:1']), 0, 1);
    expect(only(events, 'hit').slice(0, 13).every((e) => e.who === 1 && e.chain === 0)).toBe(true);
    expect(kinds(events).slice(14)).toEqual(['leave', 'ignite', 'hit', 'burn', 'leave', 'win']);
    expect(only(events, 'ignite')).toEqual([{ type: 'ignite', who: 0, chain: 1 }]);
    expect(only(events, 'burn')).toEqual([{ type: 'burn', who: 0, cell: 8, from: 7, chain: 1 }]);
    expect(state.status).toBe('won');
  });
  it('its own colour burns as well, without using the share', () => {
    const { events, state } = taps(game(['11111', '10001', '11111'], ['0:1', '1:12', '0:2']), 0, 1);
    expect(only(events, 'hit').filter((e) => e.who === 0)).toHaveLength(1);
    expect(only(events, 'burn')).toHaveLength(1);
    expect(state.tags.filter((t) => t !== null)).toEqual([0]);
  });
  it('fire that opens the path of another waiting talisman lights that one too', () => {
    const rows = ['11111', '12221', '12021', '12221', '11111'];
    const { state, events } = taps(game(rows, ['0:1', '2:8', '1:16']), 0, 1, 2);
    expect(only(events, 'ignite').map((e) => [e.who, e.chain])).toEqual([[1, 1], [0, 2]]);
    expect(state.status).toBe('won');
  });
  it('some level reaches a chain of three', () => {
    expect(Math.max(...LEVELS.map((l) => bold(createGame(l)).best))).toBeGreaterThanOrEqual(3);
  });
  it('burnt tags cost no share, and every burnt tag touched the one that lit it', () => {
    const end = bold(createGame(LEVELS[11]!));
    let s = createGame(LEVELS[11]!);
    for (const lane of end.order) {
      const r = step(s, { type: 'tap', lane });
      for (const e of only(r.events, 'burn')) {
        const [a, b] = [e.cell, e.from].map((c) => [c % s.cols, Math.floor(c / s.cols)] as const);
        expect(Math.abs(a![0] - b![0]) + Math.abs(a![1] - b![1])).toBe(1);
      }
      for (const who of new Set(only(r.events, 'hit').map((e) => e.who))) {
        const left = only(r.events, 'hit').filter((e) => e.who === who).map((e) => e.left);
        left.slice(1).forEach((n, i) => expect(n).toBe(left[i]! - 1));
      }
      s = r.state;
    }
    expect(s.status).toBe('won');
  });
  it('switched off, the talisman just goes on: nothing ignites and nothing burns', () => {
    const { state, events } = taps(game(['11111', '10021', '11111'], ['0:2', '1:12', '2:1'], { fire: false }), 0, 1);
    expect(kinds(events)).toContain('resume');
    expect(kinds(events)).not.toContain('ignite');
    expect(kinds(events)).not.toContain('burn');
    expect(state.tags.filter((t) => t !== null)).toEqual([2]);
  });
});

describe('slots', () => {
  it('a talisman leaves at once when its colour is gone, whatever share is left', () => {
    const { state, events } = taps(game(['11111.', '101.12', '11111.'], ['0:5', '1:12', '2:1']), 0, 1);
    expect(state.status).toBe('playing');
    expect(only(events, 'leave')).toContainEqual({ type: 'leave', who: 0, spare: 4 });
    const dead = taps(game(['01'], ['0:1 0:3', '1:1', '']), 0, 0);
    expect(kinds(dead.events)).toEqual(['stick', 'leave']);
  });
  const jam = ['0:1 0:1', '2:1 2:1', '3:1 1:20'];
  const rows = ['111111', '102231', '111111', '111111'];
  it('four waiting talismans lose, and only then', () => {
    const three = taps(game(['11111', '10231', '11111'], ['0:1 0:1', '2:1', '3:1']), 0, 1, 2);
    expect(three.state.status).toBe('playing');
    const four = taps(three.state, 0);
    expect(four.state.status).toBe('lost');
    expect(four.events.at(-1)).toEqual({ type: 'lose' });
    expect(step(four.state, { type: 'tap', lane: 1 }).error).toBe('over');
  });
  it('rewinds three taps, once', () => {
    const lost = taps(game(rows, jam), 0, 1, 2, 0).state;
    expect(lost.status).toBe('lost');
    const back = step(lost, { type: 'rewind' }).state;
    expect(back).toEqual({ ...replay(createGame(level(rows, jam)), [0]), rewound: true });
    const again = taps(back, 1, 2, 0).state;
    expect(again.status).toBe('lost');
    expect(step(again, { type: 'rewind' })).toMatchObject({ error: 'no-rewind' });
    expect(step(back, { type: 'rewind' }).error).toBe('no-rewind');
  });
  it('the lent fifth slot holds a fourth waiting talisman', () => {
    const s = taps(game(rows, jam, { slots: 5 }), 0, 1, 2, 0).state;
    expect(s.status).toBe('playing');
    expect(s.slots.filter(Boolean)).toHaveLength(4);
    expect(taps(s, 1).state.status).toBe('lost');
  });
});

describe('determinism', () => {
  it('the same order gives the same states and events, and states survive JSON', () => {
    for (const def of LEVELS)
      for (const fire of [true, false]) {
        const { order } = random(createGame(def, { fire }), seeded(def.id));
        let a = createGame(def, { fire });
        let b = createGame(def, { fire });
        for (const lane of order) {
          const x = step(a, { type: 'tap', lane });
          const y = step(JSON.parse(JSON.stringify(b)) as GameState, { type: 'tap', lane });
          expect(y).toEqual(x);
          a = x.state;
          b = y.state;
        }
        expect(replay(createGame(def, { fire }), order)).toEqual(a);
      }
  });
  it('a step leaves the old state alone', () => {
    const s = createGame(LEVELS[5]!);
    const before = JSON.stringify(s);
    step(s, { type: 'tap', lane: 0 });
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('levels', () => {
  it('twelve, three lanes each, shares equal to tags for every colour', () => {
    expect(LEVELS.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect([...STRONG]).toEqual([10]);
    for (const l of LEVELS) {
      const s = createGame(l);
      expect(s.lanes).toHaveLength(3);
      expect(new Set(l.rows.map((r) => r.length)).size).toBe(1);
      for (const k of [0, 1, 2, 3, 4]) {
        const share = s.lanes.flat().reduce((n, u) => n + (u.kind === k ? u.share : 0), 0);
        expect(share, `level ${l.id} kind ${k}`).toBe(s.tags.filter((t) => t === k).length);
      }
      for (const lane of s.lanes) expect(lane.length).toBeLessThanOrEqual(7);
    }
  });
  it('every level can be won without help, with fire and without', () => {
    for (const l of LEVELS) for (const fire of [true, false]) {
      const order = solve(createGame(l, { fire }));
      expect(order, `level ${l.id}`).not.toBeNull();
      expect(replay(createGame(l, { fire }), order!).status).toBe('won');
    }
  });
  it('levels 1–9 are won in any order, and level 3 always catches fire', () => {
    for (const l of LEVELS.slice(0, 9)) for (const fire of [true, false]) expect(exhaust(createGame(l, { fire })).losable, `level ${l.id}`).toBe(false);
    expect(exhaust(createGame(LEVELS[2]!)).minIgnitions).toBeGreaterThanOrEqual(1);
  });
  it('the strong level punishes carelessness but not foresight, and holding lights more fires', () => {
    for (const id of [10, 12]) {
      const s = createGame(LEVELS[id - 1]!);
      const plays = Array.from({ length: 200 }, (_, i) => random(s, seeded(i + 1)));
      const wins = plays.filter((p) => p.won).length;
      expect(wins).toBeGreaterThan(20);
      expect(wins).toBeLessThan(150);
      const best = bold(s);
      expect(best.won).toBe(true);
      expect(best.ignitions).toBeGreaterThan(safe(s, seeded(1)).ignitions + 1);
    }
  });
});
