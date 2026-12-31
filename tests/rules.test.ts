import { describe, expect, it } from 'vitest';
import { every, losable } from '../scripts/bot';
import { act, Board, did } from '../scripts/fast';
import { LEVELS, pairName, PAIR_NAMES } from '../src/content';
import { burnCells, burned, createGame, explain, firstRoom, GIFT, isExposed, isTag, LINE, peeled, reaches, replay, roomCount, roomsOf, seeded, shapesOf, SHAPES, shortage, standing, step, toBurn, UNDOS, wasted, weakestLine, type GameEvent, type GameState, type Kind, type LevelDef } from '../src/core';

const level = (rows: string[], tray: string): LevelDef => ({ id: 1, rows, tray });
const light = (s: GameState, room: number, ...ids: number[]) => step(s, { type: 'light', room, ids });
const cells = (events: GameEvent[], type: 'hit' | 'burn', link?: number): number[] => events.flatMap((e) => (e.type === type && (link === undefined || e.link === link) ? [e.cell] : []));
/** Lights random lines, broken ones too, until the game is over. */
function wander(def: LevelDef, seed: number, gift = false): { state: GameState; events: GameEvent[] }[] {
  const pick = seeded(seed);
  const out: { state: GameState; events: GameEvent[] }[] = [];
  for (let s = createGame(def, { gift }); s.status === 'playing'; ) {
    const starts = s.tray.flatMap((t) => Array.from({ length: roomCount(def) }, (_, r) => r).filter((r) => reaches(s, r, t.kind)).map((r) => [r, t.id] as const));
    const [room, first] = starts[pick(starts.length)]!;
    const rest = s.tray.map((t) => t.id).filter((id) => id !== first);
    const ids = [first];
    for (let n = pick(LINE); n > 0 && rest.length; n--) ids.push(...rest.splice(pick(rest.length), 1));
    const r = light(s, room, ...ids);
    expect(r.error).toBeUndefined();
    out.push(r);
    s = r.state;
  }
  return out;
}

describe('a line', () => {
  it('starts without fire: the first talisman only takes off its own colour, up to its share', () => {
    const r = light(createGame(level(['00000', '11111'], '0:3 1:5')), 0, 0);
    expect(cells(r.events, 'hit')).toHaveLength(3);
    expect(cells(r.events, 'burn')).toEqual([]);
    expect(r.state.tags.filter((t) => t === 0)).toHaveLength(2);
    expect(r.state.lines[0]!.links[0]).toMatchObject({ shapes: [], peeled: 3, burned: 0 });
  });

  it('burns from the second talisman on, with its own shape joined with that of the one to its left', () => {
    expect(shapesOf([0, 1, 1, 3])).toEqual([[], [1, 0], [1], [3, 1]]);
    const s = createGame(level(['2222222', '2222222', '2221222', '2222222', '.0.....'], '0:1 1:1 2:9'));
    // The one tag of kind 1 is buried; uncover it so that the pair burns around it.
    s.tags[17 - 7] = null;
    const r = light(s, 0, 0, 1);
    const at = cells(r.events, 'hit', 1);
    expect(at).toEqual([17]);
    const want = burnCells(17, [1, 0], 7, 35).filter((c) => isTag(s.tags[c]) && c !== 29);
    expect([...cells(r.events, 'burn', 1)].sort()).toEqual([...want].sort());
    expect(want.length).toBeGreaterThan(SHAPES[1].length);
  });

  it('reads the pair from the colours, not from the direction, but the right one does the work', () => {
    const def = level(['0101010', '1010101'], '0:2 1:2');
    const a = light(createGame(def), 0, 0, 1).state.lines[0]!;
    const b = light(createGame(def), 0, 1, 0).state.lines[0]!;
    expect(pairName(a.links[1]!.shapes)).toBe(pairName(b.links[1]!.shapes));
    expect(a.links[1]!.kind).toBe(1);
    expect(b.links[1]!.kind).toBe(0);
  });

  it('spends every talisman that acted, whatever is left of its share', () => {
    const r = light(createGame(level(['0011'], '0:5 1:1 1:1')), 0, 0);
    expect(r.state.tray.map((t) => t.id)).toEqual([1, 2]);
    expect(r.events.find((e) => e.type === 'leave')).toMatchObject({ who: 0, spare: 3 });
    expect(wasted(r.state.lines[0]!)).toBe(3);
  });

  it('breaks where a colour has nothing bare, points at the nearest buried tag, and gives the rest back', () => {
    const s = createGame(level(['000000', '011110', '012210', '011110', '000000'], '0:3 1:9 2:4'));
    // Three tags of the ring go, and 1 is bare then, but 2 is not.
    const r = light(s, 0, 0, 2, 1);
    expect(r.events.find((e) => e.type === 'break')).toMatchObject({ who: 2, link: 1, kind: 2, back: [2, 1] });
    const stop = r.events.find((e) => e.type === 'break')!;
    expect(stop.type === 'break' && stop.cell !== null && r.state.tags[stop.cell]).toBe(2);
    expect(r.state.tray.map((t) => t.id)).toEqual([1, 2]);
    expect(r.state.lines[0]).toMatchObject({ ids: [0, 2, 1], broke: 2 });
    expect(r.state.lines[0]!.links).toHaveLength(1);
  });

  it('breaks with nothing to point at when the room has none of the colour at all', () => {
    const r = light(createGame(level(['00#11'], '0:1 1:2')), 0, 0, 1);
    expect(r.events.find((e) => e.type === 'break')).toMatchObject({ cell: null });
  });

  it('is refused when the first has nothing to take off, and for lines that cannot be', () => {
    const s = createGame(level(['000', '010', '000', '###', '111'], '0:9 1:9 0:1 0:1 0:1 0:1'));
    expect(light(s, 0, 1).error).toBe('cold');
    expect(light(s, 1, 1).error).toBeUndefined();
    for (const ids of [[], [0, 0], [99], [0, 2, 3, 4, 5]]) {
      const r = light(s, 0, ...ids);
      expect(r.error).toBe('line');
      expect(r.state).toBe(s);
    }
  });

  it('stays in its room, peeling and burning', () => {
    for (const def of LEVELS)
      for (let seed = 0; seed < 20; seed++)
        for (const { state, events } of wander(def, seed)) {
          const { room } = state.lines.at(-1)!;
          for (const e of events) if (e.type === 'hit' || e.type === 'burn') expect(roomsOf(def)[e.cell]).toBe(room);
        }
  });
});

describe('the game', () => {
  it('keeps its books on every line of every random game', () => {
    for (const def of LEVELS)
      for (let seed = 100; seed < 130; seed++) {
        let before = createGame(def, { gift: seed % 2 === 0 });
        for (const { state, events } of wander(def, seed, seed % 2 === 0)) {
          const lit = state.lines.at(-1)!;
          const gone = before.tags.filter(isTag).length - state.tags.filter(isTag).length;
          expect(gone).toBe(peeled(lit) + burned(lit));
          expect(cells(events, 'hit')).toHaveLength(peeled(lit));
          expect(cells(events, 'burn')).toHaveLength(burned(lit));
          expect(state.tray.length).toBe(before.tray.length - lit.links.length);
          expect(new Set([...cells(events, 'hit'), ...cells(events, 'burn')]).size).toBe(gone);
          before = state;
        }
      }
  });

  it('is lost exactly when tags are left and nothing in the tray can take one off', () => {
    let lost = 0;
    for (const def of LEVELS)
      for (let seed = 200; seed < 240; seed++)
        for (const { state } of wander(def, seed)) {
          const left = state.tags.some(isTag);
          const can = state.tray.some((t) => state.tags.some((k, c) => k === t.kind && isExposed(state, c)));
          expect(state.status).toBe(!left ? 'won' : can ? 'playing' : 'lost');
          lost += Number(state.status === 'lost');
        }
    expect(lost).toBeGreaterThan(20);
  });

  it('counts what has to burn: tags less the share that is left, and lost share brings it up', () => {
    const s = createGame(level(['00000', '11111'], '0:3 1:9'));
    expect(shortage(s)).toEqual([2, 0, 0, 0, 0]);
    const wide = createGame(level(['00.00', '11111'], '0:9 0:9'));
    expect(toBurn(wide)).toBe(5);
    const buried = createGame(level(['1111', '1001', '1111'], '1:1 0:4 0:4'));
    expect(toBurn(light(buried, 0, 0).state)).toBe(9);
  });

  it('gives the same result for the same actions, from JSON too', () => {
    for (const def of LEVELS)
      for (let seed = 300; seed < 310; seed++) {
        const games = wander(def, seed);
        const last = games.at(-1)!.state;
        expect(replay(createGame(def), last.lines)).toEqual(last);
        const half = JSON.parse(JSON.stringify(games[0]!.state)) as GameState;
        const next = last.lines[1];
        if (next) expect(light(half, next.room, ...next.ids).state).toEqual(games[1]!.state);
        expect(wander(def, seed).at(-1)).toEqual(games.at(-1));
      }
  });

  it('never changes the state it was given', () => {
    const s = createGame(LEVELS[2]!);
    const text = JSON.stringify(s);
    const games = wander(LEVELS[2]!, 1);
    light(s, games[0]!.state.lines[0]!.room, ...games[0]!.state.lines[0]!.ids);
    expect(JSON.stringify(s)).toBe(text);
  });

  it('takes the last line back, three times, also after a loss, never after a win', () => {
    const def = LEVELS.at(-1)!;
    let games = wander(def, 400);
    for (let seed = 401; games.at(-1)!.state.status !== 'lost' || games.length < 3; seed++) games = wander(def, seed);
    let s = games.at(-1)!.state;
    for (let i = 1; i <= 2; i++) {
      s = step(s, { type: 'undo' }).state;
      expect(s).toEqual({ ...games.at(-1 - i)!.state, undos: UNDOS - i });
    }
    s = step(s, { type: 'undo' }).state;
    expect(s.undos).toBe(0);
    if (s.lines.length) expect(step(s, { type: 'undo' }).error).toBe('no-undo');
    expect(step(createGame(def), { type: 'undo' }).error).toBe('no-undo');
    const won = light(createGame(level(['0'], '0:1')), 0, 0).state;
    expect(won.status).toBe('won');
    expect(step(won, { type: 'undo' }).error).toBe('no-undo');
    expect(light(won, 0, 0).error).toBe('over');
  });

  it('has the magpie bring one talisman of the colour that is shortest', () => {
    for (const def of LEVELS) {
      const s = createGame(def);
      const g = createGame(def, { gift: true });
      const most = Math.max(...shortage(s));
      if (!most) expect(g).toEqual(s);
      else expect(g.tray.at(-1)).toEqual({ id: s.tray.length, kind: shortage(s).indexOf(most), share: Math.min(GIFT, most) });
    }
  });

  it('goes on to the first room that is not clear', () => {
    const s = createGame(level(['0#1#0'], '0:1 1:1 0:1'));
    expect(firstRoom(s)).toBe(0);
    const t = light(s, 0, 0).state;
    expect([standing(t, 0), firstRoom(t)]).toEqual([0, 1]);
  });
});

describe('the explanation of a loss', () => {
  it('names the colour, where its talismans went, and what they lost', () => {
    // 재물: three talismans, all used up in two rooms with share to spare, one tag left in the third.
    let s = createGame(level(['11#1#1'], '1:4 1:3 1:2 0:1'));
    s = light(s, 0, 0).state;
    s = light(s, 1, 1).state;
    s = { ...s, tray: s.tray.filter((t) => t.kind !== 1) };
    const why = explain({ ...s, status: 'lost' });
    expect(why).toMatchObject({ kind: 1, count: 1, rooms: [2], spent: { cards: 2, rooms: [0, 1], wasted: 4 }, lines: [0, 1], left: [{ kind: 1, count: 1, rooms: [2] }] });
  });

  it('tells which colour is locked in behind which', () => {
    const s = light(createGame(level(['11111', '11111', '11011', '11111', '11111'], '1:2 0:4')), 0, 0).state;
    expect(s.status).toBe('lost');
    expect(explain(s)).toMatchObject({ kind: 1, count: 22, sealed: [{ kind: 0, cards: 1, by: 1 }] });
  });

  it('always blames a colour with bare tags and no talisman, on every random loss', () => {
    let seen = 0;
    for (const def of LEVELS)
      for (let seed = 500; seed < 560; seed++) {
        const s = wander(def, seed).at(-1)!.state;
        if (s.status !== 'lost') continue;
        seen++;
        const why = explain(s);
        expect(s.tray.some((t) => t.kind === why.kind)).toBe(false);
        expect(s.tags.some((t, c) => t === why.kind && isExposed(s, c))).toBe(true);
        expect(why.left.reduce((n, l) => n + l.count, 0)).toBe(s.tags.filter(isTag).length);
        for (const x of why.sealed) {
          expect(x.by).not.toBe(x.kind);
          expect(s.tags.some((t, c) => t === x.by && isExposed(s, c))).toBe(true);
        }
      }
    expect(seen).toBeGreaterThan(30);
  });

  it('finds the line that burned least for what it cost', () => {
    const link = (burned: number) => ({ id: 0, kind: 0 as Kind, share: 1, shapes: [], peeled: 1, burned });
    const line = (...b: number[]) => ({ room: 0, ids: [], links: b.map(link), broke: null });
    expect(weakestLine([line(0, 9), line(0, 2, 4), line(4)])).toBe(1);
    expect(weakestLine([line(3)])).toBeNull();
    expect(weakestLine([line(3), line(3)])).toBeNull();
  });
});

describe('the levels', () => {
  it('are six, read well, and split into the rooms they should', () => {
    expect(LEVELS.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(roomCount(LEVELS[0]!)).toBe(1);
    expect(roomCount(LEVELS[1]!)).toBe(2);
    for (const def of LEVELS) {
      expect(new Set(def.rows.map((r) => r.length)).size).toBe(1);
      expect(def.rows.join('')).toMatch(/^[0-4.#]+$/);
      expect(roomCount(def)).toBeLessThanOrEqual(5);
      // 24 px a tag on a screen of 360×640, and two rows of talismans with the one the magpie brings.
      expect(def.rows[0]!.length).toBeLessThanOrEqual(13);
      expect(def.rows.length).toBeLessThanOrEqual(11);
      expect(def.tray.split(' ').length).toBeLessThanOrEqual(13);
      // Sorted, because that is how the tray shows them.
      const list = def.tray.split(' ');
      expect([...list].sort()).toEqual(list);
    }
  });

  it('cannot be lost on 1 and 2, whatever is lit, and need fire from 3 on', () => {
    for (const def of LEVELS.slice(0, 2)) {
      expect(toBurn(createGame(def))).toBe(0);
      expect(losable(new Board(def), 3_000_000)).toBe(false);
      for (let seed = 0; seed < 100; seed++) expect(wander(def, seed).at(-1)!.state.status).toBe('won');
    }
    for (const def of LEVELS.slice(2)) expect(toBurn(createGame(def))).toBeGreaterThan(5);
  });

  it('play the same in the quick engine of the scripts', () => {
    for (const def of LEVELS) {
      const board = new Board(def);
      for (let seed = 600; seed < 620; seed++) {
        const tags = board.rooms.map((r) => r.start.slice());
        for (const { state } of wander(def, seed)) {
          const { room, links } = state.lines.at(-1)!;
          links.forEach((l, i) => {
            act(board.rooms[room]!, tags[room]!, l.kind, l.share, i ? links[i - 1]!.kind : -1);
            expect([did.peeled, did.burned]).toEqual([l.peeled, l.burned]);
          });
          expect([...tags[room]!].map((t) => (t < 0 ? null : t))).toEqual(state.tags.filter((_, c) => roomsOf(def)[c] === room));
        }
      }
      let lines = 0;
      every({ board, tags: board.rooms.map((r) => r.start), tray: board.tray }, 0, 2, () => lines++);
      expect(lines).toBeGreaterThan(3);
    }
  });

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

  it('have a name for each of the ten pairs', () => {
    expect(Object.keys(PAIR_NAMES)).toHaveLength(10);
    for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) expect(pairName([b, a] as Kind[])).toBeTruthy();
  });
});
