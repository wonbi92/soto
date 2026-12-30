import { describe, expect, it } from 'vitest';
import { LEVELS, PAIR_NAMES, pairName, STRONG } from '../src/content';
import { burnCells, createGame, replay, saved, seeded, SHAPES, step, type GameEvent, type GameState, type Kind, type LevelDef, type Mode } from '../src/core';
import { bold, duo, exhaust, random, solve } from '../scripts/bot';

const MODES: Mode[] = ['shape', 'plain', 'off'];
const level = (rows: string[], lanes: string[]): LevelDef => ({ id: 0, rows, lanes });
const game = (rows: string[], lanes: string[], options = {}) => createGame(level(rows, lanes), { mode: 'plain', ...options });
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
    expect(kinds(events).slice(14)).toEqual(['leave', 'ignite', 'hit', 'burn', 'leave', 'discard', 'win']);
    expect(only(events, 'ignite')).toEqual([{ type: 'ignite', who: 0, chain: 1, shapes: [3], by: null }]);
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
    const start = createGame(LEVELS[11]!, { mode: 'plain' });
    const end = bold(start);
    let s = start;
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
    const { state, events } = taps(game(['11111', '10021', '11111'], ['0:2', '1:12', '2:1'], { mode: 'off' }), 0, 1);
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
    expect(back).toEqual({ ...replay(game(rows, jam), [0]), rewound: true });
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

describe('shapes', () => {
  const at = (kinds: Kind[]) => burnCells(24, kinds, 7, 49).map((c) => [(c % 7) - 3, Math.floor(c / 7) - 3].join());
  it('every luck burns its own cells', () => {
    expect(at([0]).sort()).toEqual(['-1,-1', '1,-1', '-1,1', '1,1'].sort());
    expect(at([1]).sort()).toEqual(['-1,0', '-2,0', '1,0', '2,0'].sort());
    expect(at([2]).sort()).toEqual(['0,-1', '0,-2', '0,1', '0,2'].sort());
    expect(at([3]).sort()).toEqual(['0,-1', '0,1', '-1,0', '1,0'].sort());
    expect(at([4])).toHaveLength(8);
    expect(burnCells(0, [1], 7, 49)).toEqual([1, 2]); // never around the edge
  });
  it('any two together reach further than either', () => {
    for (const a of [0, 1, 2, 3, 4] as Kind[]) for (const b of [0, 1, 2, 3, 4] as Kind[]) if (a !== b) expect(at([a, b]).length).toBeGreaterThan(Math.max(SHAPES[a].length, SHAPES[b].length));
  });

  const shaped = (rows: string[], lanes: string[]) => game(rows, lanes, { mode: 'shape' });
  it('in the game, exactly those cells burn', () => {
    // The 0 in the middle is opened from above by an ordinary run of 2.
    const rows = ['1112111', '1112111', '1110111', '1111111', '1111111'];
    const { events } = taps(shaped(rows, ['0:1', '2:2', '1:33']), 0, 1);
    expect(only(events, 'ignite')).toEqual([{ type: 'ignite', who: 0, chain: 1, shapes: [0], by: null }]);
    expect(only(events, 'burn').map((e) => e.cell).sort((a, b) => a - b)).toEqual([9, 11, 23, 25]);
  });
  it('fire passes its own shape to the one it lights, and only its own', () => {
    // 4 (ordinary) opens 1; 1 burns two cells sideways and opens 2; 2 burns up and down and opens 3.
    const rows = ['0000000000', '0000000000', '0000000000', '4100200000', '0000000000', '0000030000', '0000000000', '0000000000'];
    const s = shaped(rows, ['1:1 4:1', '2:1', '3:1 0:76']);
    const { events } = taps(s, 0, 1, 2, 0);
    const lit = only(events, 'ignite');
    expect(lit[0]).toMatchObject({ who: 0, shapes: [1], by: null });
    const next = lit.find((e) => e.who === 1)!;
    expect(next).toMatchObject({ shapes: [2, 1], by: 0 });
    const last = lit.find((e) => e.who === 2)!;
    expect(last).toMatchObject({ shapes: [3, 2], by: 1 }); // not 1 as well
  });
  it('the inherited shape burns too, together with its own', () => {
    let seen = 0;
    for (const l of LEVELS.slice(2)) {
      let s = createGame(l);
      for (const lane of duo(s).order) {
        const r = step(s, { type: 'tap', lane });
        let shapes: Kind[] = [];
        let tags = [...s.tags];
        r.events.forEach((e, i) => {
          if (e.type === 'ignite') {
            shapes = e.shapes;
            expect(shapes.length).toBeLessThanOrEqual(2);
          }
          if (e.type === 'hit' && e.chain) {
            tags[e.cell] = null;
            const due = burnCells(e.cell, shapes, s.cols, tags.length).filter((c) => tags[c] !== null);
            const burnt = r.events.slice(i + 1, i + 1 + due.length).map((x) => (x.type === 'burn' ? x.cell : -1));
            expect(burnt).toEqual(due);
            for (const c of due) tags[c] = null;
            if (shapes.length > 1) seen++;
          } else if (e.type === 'hit') tags[e.cell] = null;
        });
        expect(r.state.tags).toEqual(tags);
        s = r.state;
      }
    }
    expect(seen).toBeGreaterThan(10);
  });
  it('plain fire is the same for everybody and passes nothing on', () => {
    for (const l of LEVELS) expect(bold(createGame(l, { mode: 'plain' })).pairs).toEqual([]);
  });
});

describe('talismans nobody needs', () => {
  it('leave the head of a lane by themselves, one after another', () => {
    const { state, events } = taps(game(['11.22'], ['1:2', '1:1 1:3 2:2', '2:1 1:1']), 0);
    expect(only(events, 'discard')).toEqual([
      { type: 'discard', lane: 1, kind: 1, share: 1 },
      { type: 'discard', lane: 1, kind: 1, share: 3 },
    ]);
    expect(state.lanes.map((l) => l.map((u) => u.kind))).toEqual([[], [2], [2, 1]]);
    expect(state.taps).toEqual([0]);
  });
  it('a live game never shows a dead head, and what was not played is counted', () => {
    for (const l of LEVELS) for (const mode of MODES) {
      let s = createGame(l, { mode });
      const units = s.lanes.flat().length;
      let gone = 0;
      for (const lane of bold(s).order) {
        const r = step(s, { type: 'tap', lane });
        gone += only(r.events, 'discard').length;
        s = r.state;
        for (const lane of s.lanes) if (lane[0]) expect(s.tags).toContain(lane[0].kind);
      }
      expect(s.status).toBe('won');
      expect(saved(s)).toBe(gone);
      expect(saved(s)).toBe(units - s.taps.length);
      if (mode === 'off') expect(saved(s)).toBe(0);
    }
  });
});

describe('determinism', () => {
  it('the same order gives the same states and events, and states survive JSON', () => {
    for (const def of LEVELS)
      for (const mode of MODES) {
        const { order } = random(createGame(def, { mode }), seeded(def.id));
        let a = createGame(def, { mode });
        let b = createGame(def, { mode });
        for (const lane of order) {
          const x = step(a, { type: 'tap', lane });
          const y = step(JSON.parse(JSON.stringify(b)) as GameState, { type: 'tap', lane });
          expect(y).toEqual(x);
          a = x.state;
          b = y.state;
        }
        expect(replay(createGame(def, { mode }), order)).toEqual(a);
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
    for (const l of LEVELS) for (const mode of MODES) {
      const order = solve(createGame(l, { mode }));
      expect(order, `level ${l.id}`).not.toBeNull();
      expect(replay(createGame(l, { mode }), order!).status).toBe('won');
    }
  });
  it('levels 1–5 are won in any order, and level 3 always catches fire', () => {
    for (const l of LEVELS.slice(0, 5)) for (const mode of MODES) expect(exhaust(createGame(l, { mode })).losable, `level ${l.id}`).toBe(false);
    for (const mode of ['shape', 'plain'] as const) expect(exhaust(createGame(LEVELS[2]!, { mode })).minIgnitions).toBeGreaterThanOrEqual(1);
  });
  it('careless play loses some from level 6 and a lot on 10 and 12; foresight wins everything in every mode', () => {
    const wins = LEVELS.map((l) => Array.from({ length: 200 }, (_, i) => random(createGame(l), seeded(i + 1))).filter((p) => p.won).length / 200);
    for (const [id, low, high] of [[6, 0.8, 0.96], [7, 0.8, 0.96], [8, 0.65, 0.87], [9, 0.65, 0.87], [10, 0.35, 0.65], [12, 0.15, 0.45]] as const) {
      expect(wins[id - 1], `level ${id}`).toBeGreaterThan(low);
      expect(wins[id - 1], `level ${id}`).toBeLessThan(high);
    }
    for (const l of LEVELS) for (const mode of MODES) for (const bot of [bold, duo]) expect(bot(createGame(l, { mode })).won, `level ${l.id} ${mode}`).toBe(true);
  });
  it('from level 3 on, parking no more than two talismans is enough for a named pair', () => {
    for (const l of LEVELS.slice(2)) {
      const play = duo(createGame(l));
      expect(play.pairs.length, `level ${l.id}`).toBeGreaterThanOrEqual(1);
      expect(play.peak).toBeLessThanOrEqual(2);
    }
  });
  it('ten pairs, ten names', () => {
    expect(Object.keys(PAIR_NAMES)).toHaveLength(10);
    expect(new Set(Object.values(PAIR_NAMES)).size).toBe(10);
    expect(pairName([2, 1])).toBe('십자불');
    for (const n of Object.values(PAIR_NAMES)) expect(n).toMatch(/^[가-힣]{2,4}$/);
  });
});
