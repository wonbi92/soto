import { describe, expect, it } from 'vitest';
import { LEVELS, PAIR_NAMES, pairName, STRONG } from '../src/content';
import { BEAM, burnCells, createGame, GIFT, lossOf, replay, roomsOf, saved, seeded, SHAPES, shortage, step, toBurn, type GameEvent, type GameState, type Kind, type LevelDef } from '../src/core';
import { anyOrder, board, casual, CASUAL, play, random, sender } from '../scripts/bot';
import { average, chains, many, slack } from '../scripts/measure';

const isTag = (t: GameState['tags'][number]): t is Kind => t !== null && t !== BEAM;
/** An order of taps that wins, one per level. */
const good = LEVELS.map((l) => many(board(l), casual(CASUAL.eager), 300).find((p) => p.won)!.order);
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
    const { state, events } = taps(game(['11111', '11321', '11111'], ['3:1', '1:13', '2:1']), 0, 1);
    expect(only(events, 'hit').slice(0, 13).every((e) => e.who === 1 && e.chain === 0)).toBe(true);
    expect(kinds(events).slice(14)).toEqual(['leave', 'ignite', 'hit', 'burn', 'leave', 'discard', 'win']);
    expect(only(events, 'ignite')).toEqual([{ type: 'ignite', who: 0, chain: 1, shapes: [3], by: null }]);
    expect(only(events, 'burn')).toEqual([{ type: 'burn', who: 0, cell: 8, from: 7, chain: 1 }]);
    expect(state.status).toBe('won');
  });
  it('its own colour burns as well, without using the share', () => {
    const { events, state } = taps(game(['11111', '13331', '11111'], ['3:1', '1:12', '3:2']), 0, 1);
    expect(only(events, 'hit').filter((e) => e.who === 0)).toHaveLength(1);
    expect(only(events, 'burn')).toHaveLength(1);
    expect(state.tags.filter((t) => t !== null)).toEqual([3]);
  });
  it('fire that opens the path of another waiting talisman lights that one too', () => {
    const rows = ['11111', '14441', '14041', '14441', '11111'];
    const { state, events } = taps(game(rows, ['0:1', '4:8', '1:16']), 0, 1, 2);
    expect(only(events, 'ignite').map((e) => [e.who, e.chain])).toEqual([[1, 1], [0, 2]]);
    expect(state.status).toBe('won');
  });
  it('burnt tags cost no share, lie within the shape and in the same room', () => {
    let across = 0;
    LEVELS.forEach((l, n) => {
      const room = roomsOf(l);
      let s = createGame(l);
      for (const lane of good[n]!) {
        const r = step(s, { type: 'tap', lane });
        let shapes: Kind[] = [];
        for (const e of r.events) {
          if (e.type === 'ignite') shapes = e.shapes;
          if (e.type === 'burn') {
            expect(burnCells(e.from, shapes, s.cols, s.tags.length)).toContain(e.cell);
            expect(room[e.cell]).toBe(room[e.from]);
          }
          if (e.type === 'hit' && e.chain) across += burnCells(e.cell, shapes, s.cols, s.tags.length).filter((c) => isTag(r.state.tags[c]!) && room[c] !== room[e.cell]).length;
        }
        for (const who of new Set(only(r.events, 'hit').map((e) => e.who))) {
          const left = only(r.events, 'hit').filter((e) => e.who === who).map((e) => e.left);
          left.slice(1).forEach((n, i) => expect(n).toBe(left[i]! - 1));
        }
        s = r.state;
      }
    });
    expect(across).toBeGreaterThan(0); // tags just behind a beam were spared
  });
});

describe('fire calls talismans from the lanes', () => {
  // A passage open on the left. The 1 opens the 3, whose fire takes the 2 beside it and so uncovers a 0, and so on to the 4.
  const rows = ['########', '.132024#', '########'];
  const lit = (events: GameEvent[]) => only(events, 'ignite').map((e) => [e.who, e.chain, e.shapes, e.by]);
  it('the head whose colour fire uncovers comes by itself, already lit, with the shape of the one that uncovered it', () => {
    const { state, events } = taps(game(rows, ['3:1 0:1', '1:1', '4:1']), 0, 1);
    const [first, second] = only(events, 'join');
    expect(first).toEqual({ type: 'join', who: 2, lane: 0, slot: 1, kind: 0, share: 1, cell: 12, by: 0 });
    expect(second).toMatchObject({ who: 3, lane: 2, kind: 4, by: 2 });
    expect(lit(events)).toEqual([[0, 1, [3], null], [2, 2, [0, 3], 0], [3, 3, [4, 0], 2]]);
    expect(state.status).toBe('won');
    expect(state.taps).toEqual([0, 1]);
    expect(state.played).toBe(4);
    // It starts with the very tag that called it.
    expect(only(events, 'hit').find((e) => e.who === 2)!.cell).toBe(12);
  });
  it('the talisman behind it can be called later in the same chain', () => {
    const { events } = taps(game(rows, ['3:1 0:1 4:1', '1:1', '']), 0, 1);
    expect(only(events, 'join').map((e) => [e.lane, e.kind])).toEqual([[0, 0], [0, 4]]);
  });
  it('an ordinary run calls nobody, and neither does a colour that lay open before', () => {
    expect(only(taps(game(['1111', '1001', '1111'], ['1:10', '0:2', '']), 0).events, 'join')).toEqual([]);
    const { events } = taps(game(['########', '.132..4.', '########'], ['3:1', '1:1', '4:1']), 0, 1);
    expect(only(events, 'ignite')).toHaveLength(1);
    expect(only(events, 'join')).toEqual([]);
  });
  it('of several the leftmost lane goes first', () => {
    const { events } = taps(game(rows, ['3:1', '1:1 0:1', '0:1']), 0, 1);
    expect(only(events, 'join')[0]).toMatchObject({ lane: 1, kind: 0 });
  });
  it('one waiting at the gate goes before one in a lane', () => {
    const { events } = taps(game(rows, ['3:1 0:1', '0:1 1:1', '4:1']), 0, 1, 1);
    expect(only(events, 'join').some((e) => e.kind === 0)).toBe(false);
    expect(only(events, 'ignite')[1]).toMatchObject({ who: 1, shapes: [0, 3], by: 0 });
  });
  it('needs a slot and leaves one more free, so a chain never fills the gate', () => {
    let joins = 0;
    for (const l of LEVELS)
      for (let seed = 1; seed <= 60; seed++) {
        const rng = seeded(seed);
        let s = createGame(l);
        while (s.status === 'playing') {
          const lanes = [0, 1, 2].filter((i) => s.lanes[i]!.length);
          const { state, events } = step(s, { type: 'tap', lane: lanes[rng(lanes.length)]! });
          const n = only(events, 'join').length;
          joins += n;
          if (n) {
            expect(state.slots).toContain(null);
            expect(events.at(-1)).not.toMatchObject({ type: 'lose', why: 'full' });
          }
          expect(state.played + state.lanes.flat().length + only(events, 'discard').length).toBe(s.played + s.lanes.flat().length);
          s = state;
        }
      }
    expect(joins).toBeGreaterThan(500);
  });
  it('a called talisman with share left waits like any other', () => {
    const { state, events } = taps(game(['##########', '.13202220#', '##########'], ['3:1 0:2', '1:1', '']), 0, 1);
    expect(only(events, 'join')).toHaveLength(1);
    expect(events).toContainEqual({ type: 'wait', who: 2 });
    expect(state.slots.filter(Boolean)).toMatchObject([{ id: 2, kind: 0, left: 1 }]);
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
    expect(four.events.at(-1)).toEqual({ type: 'lose', why: 'full' });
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

describe('rooms', () => {
  it('no air comes through a beam, and nothing takes it away', () => {
    const s = game(['.#.', '#0#', '.#.'], ['0:1 0:1', '', '']);
    const { state, events } = taps(s, 0);
    expect(kinds(events)).toEqual(['stick', 'wait']);
    expect(state.tags).toEqual(s.tags);
  });
  it('beams split the tags into rooms', () => {
    const def = level(['11#22', '11#22', '#####', '33.44'], ['', '', '']);
    const room = roomsOf(def);
    expect(new Set(room.filter((r) => r >= 0)).size).toBe(4);
    expect(room[0]).toBe(room[6]);
    expect(room[2]).toBe(-1);
  });
  it('fire does not cross a beam', () => {
    // The 1 in the middle burns two cells each way, but only on its side of the beam.
    const rows = (wall: string) => [`222${wall}33`, `231${wall}33`, `222${wall}33`];
    const burnt = (wall: string) => only(taps(game(rows(wall), ['1:1', '2:9 3:9', '']), 0, 1).events, 'burn').map((e) => e.cell);
    expect(burnt('#')).toEqual([7]);
    expect(burnt('3').length).toBeGreaterThan(1);
  });
});

describe('what has to burn', () => {
  it('counts, colour by colour, the tags no talisman is left for', () => {
    const s = game(['111', '222', '333'], ['1:1', '2:3', '3:2']);
    expect(shortage(s)).toEqual([0, 2, 0, 1, 0]);
    expect(toBurn(s)).toBe(3);
  });
  it('playing a talisman never changes it, fire only lowers it, and at nought the talismans are enough', () => {
    for (const [n, l] of LEVELS.entries()) {
      let s = createGame(l);
      for (const lane of good[n]!) {
        const r = step(s, { type: 'tap', lane });
        const now = toBurn(r.state);
        if (only(r.events, 'burn').length) expect(now).toBeLessThanOrEqual(toBurn(s));
        else expect(now).toBe(toBurn(s));
        s = r.state;
      }
      expect(s.status, `level ${l.id}`).toBe('won');
      expect(toBurn(s)).toBe(0);
    }
  });
  it('tags left and no talisman to act: lost', () => {
    const { state, events } = taps(game(['1111'], ['1:1', '1:2', '']), 0, 1);
    expect(state.status).toBe('lost');
    expect(events.at(-1)).toEqual({ type: 'lose', why: 'out' });
    expect(lossOf(state)).toBe('out');
    expect(toBurn(state)).toBe(1);
    expect(step(state, { type: 'rewind' }).state).toMatchObject({ status: 'playing', taps: [], rewound: true });
  });
  it('a talisman still waiting does not help when the lanes are empty', () => {
    const { state } = taps(game(['111', '101', '111'], ['0:1', '1:2', '']), 0, 1);
    expect(state.status).toBe('lost');
    expect(lossOf(state)).toBe('out');
  });
  it('the magpie brings one talisman of the colour that is shortest, and a rewind keeps it', () => {
    const s = game(['1111', '2222', '2222'], ['1:2 1:1', '2:1', '1:1 2:1'], { gift: true });
    expect(s.lanes[1]).toEqual([{ kind: 2, share: 1 }, { kind: 2, share: 6 }]);
    expect(GIFT).toBeGreaterThanOrEqual(6);
    expect(toBurn(s)).toBe(0);
    for (const l of LEVELS.slice(3)) {
      const lent = createGame(l, { gift: true });
      expect(lent.lanes.flat()).toHaveLength(createGame(l).lanes.flat().length + 1);
      expect(toBurn(lent)).toBeLessThan(toBurn(createGame(l)));
    }
    expect(createGame(LEVELS[0]!, { gift: true })).toEqual(createGame(LEVELS[0]!));
    const lost = taps(game(['111111', '222222'], ['1:1 1:1', '2:1', ''], { gift: true }), 0, 1, 0, 2).state;
    expect(lost.status).toBe('lost');
    expect(step(lost, { type: 'rewind' }).state.gift).toBe(true);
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

  const shaped = (rows: string[], lanes: string[]) => game(rows, lanes);
  it('in the game, exactly those cells burn', () => {
    // The 0 in the middle is opened from above by an ordinary run of 2.
    const rows = ['1112111', '1112111', '1110111', '1111111', '1111111'];
    const { events } = taps(shaped(rows, ['0:1', '2:2', '1:33']), 0, 1);
    expect(only(events, 'ignite')[0]).toEqual({ type: 'ignite', who: 0, chain: 1, shapes: [0], by: null });
    expect(only(events, 'burn').filter((e) => e.who === 0).map((e) => e.cell).sort((a, b) => a - b)).toEqual([9, 11, 23, 25]);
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
    for (const [n, l] of LEVELS.entries()) {
      const room = roomsOf(l);
      let s = createGame(l);
      for (const lane of good[n]!) {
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
            const due = burnCells(e.cell, shapes, s.cols, tags.length).filter((c) => isTag(tags[c]!) && room[c] === room[e.cell]);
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
    for (const [n, l] of LEVELS.entries()) {
      let s = createGame(l);
      const units = s.lanes.flat().length;
      let gone = 0;
      for (const lane of good[n]!) {
        const r = step(s, { type: 'tap', lane });
        gone += only(r.events, 'discard').length;
        s = r.state;
        for (const lane of s.lanes) if (lane[0]) expect(s.tags).toContain(lane[0].kind);
      }
      expect(saved(s)).toBe(gone);
      expect(saved(s)).toBe(units - s.played);
    }
  });
});

describe('determinism', () => {
  it('the same order gives the same states and events, and states survive JSON', () => {
    for (const def of LEVELS) {
      const { order } = play(board(def), random, seeded(def.id));
      let a = createGame(def);
      let b = createGame(def);
      for (const lane of order) {
        const x = step(a, { type: 'tap', lane });
        const y = step(JSON.parse(JSON.stringify(b)) as GameState, { type: 'tap', lane });
        expect(y).toEqual(x);
        a = x.state;
        b = y.state;
      }
      expect(replay(createGame(def), order)).toEqual(a);
    }
  });
  it('the quick copy of the rules that the bots use agrees with the game', () => {
    for (const def of LEVELS)
      for (let seed = 1; seed <= 40; seed++) {
        const b = board(def);
        const rng = seeded(seed);
        let s = createGame(def);
        let p = b.start;
        while (s.status === 'playing') {
          const moves = b.moves(p);
          const lane = moves[rng(moves.length)]!;
          const r = step(s, { type: 'tap', lane });
          s = r.state;
          p = b.tap(p, lane);
          expect([p.left, b.short(p), p.held.length, p.status, p.tapFires, p.tapPairs, b.units.map((l, i) => l.length - p.lane[i]!)]).toEqual([
            s.tags.filter(isTag).length, toBurn(s), s.slots.filter(Boolean).length, s.status === 'won' ? 1 : s.status === 'lost' ? -1 : 0, only(r.events, 'ignite').length, only(r.events, 'ignite').filter((e) => e.shapes.length > 1).length, s.lanes.map((l) => l.length),
          ]);
        }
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
  const casuals = LEVELS.map((l) => {
    const b = board(l);
    const plays = many(b, casual(CASUAL.middle), 1000);
    return { wins: average(plays).win, taps: average(plays).taps, chains: chains(b, plays) };
  });
  it('twelve, three lanes each; the talismans are enough on 1–3 and never from 4 on', () => {
    expect(LEVELS.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect([...STRONG]).toEqual([10]);
    for (const l of LEVELS) {
      const s = createGame(l);
      expect(s.lanes).toHaveLength(3);
      expect(new Set(l.rows.map((r) => r.length)).size).toBe(1);
      const tags = s.tags.filter(isTag);
      for (const k of [0, 1, 2, 3, 4]) {
        const share = s.lanes.flat().reduce((n, u) => n + (u.kind === k ? u.share : 0), 0);
        expect(share, `level ${l.id} kind ${k}`).toBeLessThanOrEqual(tags.filter((t) => t === k).length);
      }
      if (l.id < 4) expect(toBurn(s)).toBe(0);
      else {
        expect(toBurn(s), `level ${l.id}`).toBeGreaterThan(4);
        expect(new Set(roomsOf(l).filter((r) => r >= 0)).size).toBeGreaterThan(1);
      }
      for (const lane of s.lanes) expect(lane.length).toBeLessThanOrEqual(15);
    }
  });
  it('levels 1–3 are won in any order', () => {
    for (const l of LEVELS.slice(0, 3)) expect(anyOrder(board(l)).losable, `level ${l.id}`).toBe(false);
  });
  it('every level can be won without help, by somebody who never has a third waiting', () => {
    for (const l of LEVELS) {
      const found = many(board(l), casual(CASUAL.middle), 300).find((p) => p.won && p.peak < 3);
      expect(found, `level ${l.id}`).toBeDefined();
      expect(replay(createGame(l), found!.order).status).toBe('won');
    }
  });
  it('somebody who does not work anything out wins most early levels and about half of the last ones, and no level is a sudden step', () => {
    const goals: [number, number][] = [[1, 1], [1, 1], [1, 1], [0.85, 0.95], [0.85, 0.95], [0.75, 0.9], [0.6, 0.8], [0.6, 0.8], [0.6, 0.8], [0.4, 0.6], [0.4, 0.6], [0.4, 0.6]];
    casuals.forEach(({ wins: w }, i) => {
      expect(w, `level ${i + 1}`).toBeGreaterThanOrEqual(goals[i]![0] - 0.03);
      expect(w, `level ${i + 1}`).toBeLessThanOrEqual(goals[i]![1] + 0.03);
      if (i) expect(Math.abs(w - casuals[i - 1]!.wins), `up to level ${i + 1}`).toBeLessThanOrEqual(0.16);
    });
  });
  it('chains run long and there are several, and no single tap does it all', () => {
    casuals.forEach(({ chains: c, taps }, i) => {
      if (i < 2) return;
      expect(c.longest, `level ${i + 1}`).toBeGreaterThan(i < 3 ? 3 : i < 6 ? 4 : i < 9 ? 5 : 5.5);
      expect(c.threes, `level ${i + 1}`).toBeGreaterThan(i < 3 ? 0.9 : 1.4);
      if (i > 2) expect(c.most, `level ${i + 1}`).toBeLessThan(0.42);
      if (i > 2) expect(taps, `level ${i + 1}`).toBeGreaterThan(i < 6 ? 13 : i < 9 ? 17 : 20);
    });
  });
  it('parking on purpose pays from level 4 on', () => {
    for (const l of LEVELS.slice(3)) {
      const b = board(l);
      expect(average(many(b, sender, 1000)).win, `level ${l.id}`).toBeLessThan(0.6 * average(many(b, casual(CASUAL.middle), 1000)).win);
    }
  });
  it('the order is not forced: most taps keep a level winnable', () => {
    for (const l of LEVELS.slice(3)) expect(slack(board(l), casual(CASUAL.middle), 8).mean, `level ${l.id}`).toBeGreaterThan(0.8);
  }, 120_000);
  it('no colour draws a hooked cross on the house', () => {
    const one = ['X.XXX', 'X.X..', 'XXXXX', '..X.X', 'XXX.X'];
    const other = one.map((r) => [...r].reverse().join(''));
    for (const l of LEVELS)
      for (const shape of [one, other])
        for (let y = 0; y + 5 <= l.rows.length; y++)
          for (let x = 0; x + 5 <= l.rows[0]!.length; x++)
            for (const k of '01234#') {
              let same = 0;
              shape.forEach((r, i) => [...r].forEach((c, j) => (same += Number((c === 'X') === (l.rows[y + i]![x + j] === k)))));
              expect(same, `level ${l.id} at ${x},${y}`).toBeLessThan(22);
            }
  });
  it('ten pairs, ten names', () => {
    expect(Object.keys(PAIR_NAMES)).toHaveLength(10);
    expect(new Set(Object.values(PAIR_NAMES)).size).toBe(10);
    expect(pairName([2, 1])).toBe('십자불');
    for (const n of Object.values(PAIR_NAMES)) expect(n).toMatch(/^[가-힣]{2,4}$/);
  });
});
