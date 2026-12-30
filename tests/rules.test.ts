import { describe, expect, it } from 'vitest';
import { CHARMS, CHARM_BY_ID, LAST, SPIRITS, matesOf, spiritAt } from '../src/content';
import {
  bodies, createGame, hitCount, isOpen, longest, mirror, pieceCount, step,
  type CharmId, type GameEvent, type GameState, type Kind, type Unit,
} from '../src/core';

/** A spirit from rows of digits (lucks), '.' for empty; `double` rows mark double pieces with '2'. */
const board = (rows: string[], double: string[] = []): Pick<GameState, 'cells' | 'width'> => ({
  width: rows[0]!.length,
  cells: [...rows.join('')].map((c, i) => (c === '.' ? null : { kind: Number(c) as Kind, hp: double.join('')[i] === '2' ? 2 : 1 })),
});
const play = (rows: string[], lanes: [Kind, number][][], charms: CharmId[] = [], more: Partial<GameState> = {}): GameState => ({
  ...createGame(1, false), ...board(rows), status: 'play', offer: [], steps: 5,
  lanes: [0, 1, 2].map((i) => (lanes[i] ?? [[4, 1]]).map(([kind, n]): Unit => ({ kind, n }))),
  charms: charms.map((id) => ({ id, count: 0 })), ...more,
});
const rowsOf = ({ cells, width }: GameState): string[] => {
  const text = cells.map((p) => (p ? p.kind : '.')).join('');
  return Array.from({ length: cells.length / width }, (_, r) => text.slice(r * width, (r + 1) * width));
};
const send = (s: GameState, lane = 0) => {
  const r = step(s, { type: 'send', lane });
  expect(r.error).toBeUndefined();
  return r;
};
const after = (s: GameState, lane = 0): string[] => rowsOf(send(s, lane).state);
const by = (events: GameEvent[]) => events.flatMap((e) => ('by' in e && e.by && e.type !== 'gathered' ? [e.by] : []));

describe('sending a luck', () => {
  it('takes only open pieces of its colour, and goes on to those that open up', () => {
    // The 1 in the middle opens once a 1 beside it has gone.
    expect(after(play(['22222', '22122', '22122'], [[[1, 1]]]))).toEqual(['22222', '22122', '22.22']);
    expect(after(play(['22222', '22122', '22122'], [[[1, 5]]]))).toEqual(['22222', '22.22', '22.22']);
    expect(isOpen(board(['222', '212', '222']), 4)).toBe(false);
  });
  it('is a wasted step when nothing of its colour is open', () => {
    const { state, events } = send(play(['222', '212', '222'], [[[1, 9]]]));
    expect(rowsOf(state)).toEqual(['222', '212', '222']);
    expect(state.steps).toBe(4);
    expect(events[1]).toEqual({ type: 'hit', by: null, hits: [], from: [] });
  });
  it('needs two hits for a double piece', () => {
    const s = { ...play(['11'], [[[1, 2]]]), ...board(['112'], ['22.']) };
    const { state, events } = send(s);
    expect(pieceCount(state.cells)).toBe(2);
    expect(events[1]).toMatchObject({ hits: [{ fell: false }, { fell: true }] });
  });
  it('can only send the head of a lane that has one', () => {
    const s = play(['11'], [[], [[1, 1], [2, 3]]]);
    expect(step(s, { type: 'send', lane: 0 }).error).toBe('empty-lane');
    expect(step(s, { type: 'send', lane: 7 }).error).toBe('empty-lane');
    expect(step(s, { type: 'take', index: 0 }).error).toBe('not-now');
    expect(send(s, 1).state.lanes[1]).toEqual([{ kind: 2, n: 3 }]);
  });
  it('loses when the spirit reaches the gate, or when there is nothing left to send', () => {
    expect(send(play(['12'], [[[1, 1]]], [], { steps: 1 })).state).toMatchObject({ status: 'lost', steps: 0 });
    expect(send(play(['12'], [[[1, 1]], [], []])).state).toMatchObject({ status: 'lost', steps: 0 });
  });
  it('drives the spirit off with its last piece, even on the last step', () => {
    const { state, events } = send(play(['11'], [[[1, 2]]], [], { steps: 1, spirit: 2 }));
    expect(state).toMatchObject({ status: 'offer', spirit: 3, spare: [0], steps: spiritAt(3).steps });
    expect(events.map((e) => e.type)).toEqual(['sent', 'hit', 'banished', 'offered']);
    expect(send(play(['11'], [[[1, 2]]], [], { spirit: LAST })).state).toMatchObject({ status: 'won' });
  });
});

describe('each charm does what its sentence says', () => {
  it('tie: every patch touching the place where a love luck stops falls whole', () => {
    expect(after(play(['41122', '41033', '41033'], [[[0, 2]]], ['tie']))).toEqual(['4....', '4....', '4....']);
    expect(after(play(['11122', '11133', '44033'], [[[4, 2]]], ['tie']))).toEqual(['11122', '11133', '..033']);
  });
  it('twin: the piece across falls with a love piece, whatever its colour', () => {
    expect(after(play(['01232'], [[[0, 1]]], ['twin']))).toEqual(['.123.']);
    expect(mirror(5, 5)).toBe(9);
  });
  it('crush: eight love pieces bring the largest patch down', () => {
    const s = play(['0000.111', '0000.112'], [[[0, 9]]], ['crush']);
    expect(after(s)).toEqual(['........', '.......2']);
    expect(after(play(['000..111', '0000.112'], [[[0, 9]]], ['crush']))).toEqual(['.....111', '.....112']);
  });
  it('coin and roll: seven wealth pieces clear the longest column or row', () => {
    const rows = ['2......3', '2.......', '21111111', '2.......'];
    expect(after(play(rows, [[[1, 9]]], ['coin']))).toEqual(['.......3', '........', '........', '........']);
    expect(after(play(['.......2', '2......2', '........'], [[[1, 9]]], ['roll']))).toEqual(['.......2', '2......2', '........']);
    expect(longest(board(['1.', '11']), false)).toEqual([0, 2]);
    expect(longest(board(['1.', '11']), true)).toEqual([2, 3]);
  });
  it('gild: what any luck has left takes up to four other pieces, as wealth', () => {
    const { state, events } = send(play(['2222222', '2222231'], [[[3, 9]]], ['gild', 'coin']));
    expect(pieceCount(state.cells)).toBe(9);
    expect(events.find((e) => e.type === 'hit' && e.by === 'gild')).toMatchObject({ hits: [{ kind: 1 }, { kind: 1 }, { kind: 1 }, { kind: 1 }] });
    expect(state.charms[1]).toEqual({ id: 'coin', count: 4 });
    // Nothing left over, nothing gilded.
    expect(after(play(['2231'], [[[3, 1]]], ['gild']))).toEqual(['22.1']);
  });
  it('streak: the luck after a study luck takes twice as many', () => {
    expect(send(play(['11112'], [[[1, 2]]], ['streak'], { lastKind: 2 })).events[0]).toMatchObject({ n: 4 });
    expect(send(play(['11112'], [[[1, 2]]], ['streak'], { lastKind: 1 })).events[0]).toMatchObject({ n: 2 });
  });
  it('grow: four study pieces make every head larger by two', () => {
    const { lanes } = send(play(['222233'], [[[2, 4], [3, 5]], [[1, 1], [1, 1]]], ['grow'])).state;
    expect([lanes[0]![0]!.n, lanes[1]![0]!.n, lanes[1]![1]!.n]).toEqual([7, 3, 1]);
  });
  it('pals: a study luck takes the heads beside it along, for one step', () => {
    const s = play(['2134.0'], [[[2, 1]], [[1, 1], [4, 1]], [[3, 1]]], ['pals']);
    expect(after(s)).toEqual(['..34.0']);
    expect(send(s).state.steps).toBe(4);
    const middle = play(['2134.0'], [[[1, 1]], [[2, 1], [4, 1]], [[3, 1]]], ['pals']);
    expect(after(middle, 1)).toEqual(['...4.0']);
  });
  it('post: seven health pieces push the spirit one step back, never past its start', () => {
    const s = play(['33333332'], [[[3, 7]]], ['post']);
    const { steps } = spiritAt(1);
    expect(send(s).state.steps).toBe(5);
    expect(send({ ...s, steps }).state.steps).toBe(steps);
  });
  it('vine: the pieces right above and below a health piece fall, and pass it on', () => {
    expect(after(play(['21', '31', '31', '21'], [[[3, 1]]], ['vine']))).toEqual(['.1', '.1', '.1', '.1']);
  });
  it('rest: sending health costs no step', () => {
    expect(send(play(['32'], [[[3, 1]]], ['rest'])).state.steps).toBe(5);
    expect(send(play(['32'], [[[2, 1]]], ['rest'])).state.steps).toBe(4);
  });
  it('burst: the place where a ward luck stops blows up all round', () => {
    expect(after(play(['1111111', '1111111', '1111111', '1114111'], [[[4, 1]]], ['burst']))).toEqual(['1111111', '11...11', '1.....1', '1.....1']);
  });
  it('spark: five ward pieces blow up the place of the fifth', () => {
    expect(by(send(play(['1111111', '4444411'], [[[4, 5]]], ['spark'])).events)).toEqual(['spark']);
    expect(by(send(play(['1111111', '4444111'], [[[4, 5]]], ['spark'])).events)).toEqual([]);
    expect(send(play(['1111111', '4444111'], [[[4, 5]]], ['spark'])).state.charms[0]!.count).toBe(4);
  });
  it('kite: whatever is cut off from the largest body flies away, double or not', () => {
    const s = { ...play(['1'], [[[1, 1]]], ['kite']), ...board(['2221333'], ['2222.22']) };
    expect(after({ ...s, cells: s.cells.map((p) => p && p.kind === 1 ? { ...p, hp: 1 } : p) })).toEqual(['222....']);
    expect(bodies(board(['1.11']))).toEqual([[2, 3], [0]]);
  });
  it('has a test for each', () => expect(CHARMS).toHaveLength(15));
});

describe('charms set each other off', () => {
  it('through pieces, not numbers: a ward luck blows wealth loose, and the coin falls', () => {
    const s = play(['2222222', '1112222', '1412222', '1.12222'], [[[4, 1]]], ['burst', 'coin']);
    const { events, state } = send(s);
    expect(by(events)).toEqual(['burst', 'coin']);
    expect(pieceCount(state.cells)).toBeLessThan(pieceCount(s.cells) - 9);
  });
  it('gatherers keep their count from one move and one spirit to the next', () => {
    const s = send(play(['1112'], [[[1, 3]]], ['coin'])).state;
    expect(s.charms).toEqual([{ id: 'coin', count: 3 }]);
    expect(send({ ...s, lanes: [[{ kind: 2, n: 1 }], [], []] }).state).toMatchObject({ status: 'offer', charms: [{ id: 'coin', count: 3 }] });
  });
});

describe('the deal', () => {
  const seeds = Array.from({ length: 60 }, (_, i) => i + 1);
  it('starts with the small guided spirit, which any order of moves can finish', () => {
    const wins = (s: GameState): boolean[] => (s.status !== 'play' ? [s.status === 'offer'] : [0, 1, 2].flatMap((lane) => (s.lanes[lane]!.length ? wins(step(s, { type: 'send', lane }).state) : [])));
    const all = wins(createGame(1));
    expect(all.filter(Boolean).length / all.length).toBeGreaterThan(0.5);
    // A first wasted move does not cost the spirit.
    expect(wins(step(createGame(1), { type: 'send', lane: 1 }).state).some(Boolean)).toBe(true);
  });
  it('lays the whole spirit and all lanes out before the charms, from the seed alone', () => {
    for (const seed of seeds.slice(0, 10)) {
      const s = createGame(seed, false);
      expect(s).toEqual(createGame(seed, false));
      expect(s).toMatchObject({ status: 'offer', spirit: 1 });
      const { cells, lanes } = step(s, { type: 'take', index: 0 }).state;
      expect([cells, lanes]).toEqual([s.cells, s.lanes]);
    }
    expect(createGame(1, false).cells).not.toEqual(createGame(2, false).cells);
  });
  it('from the third spirit on, the lanes alone cannot do it in time', () => {
    for (const seed of seeds)
      for (let spirit = 3; spirit <= LAST; spirit++) {
        const s = { ...createGame(seed, false), spirit: spirit - 1, status: 'play' as const, ...board(['11']), lanes: [[{ kind: 1 as Kind, n: 2 }], [], []] };
        const next = step(s, { type: 'send', lane: 0 }).state;
        const most = next.lanes.flat().map((u) => u.n).sort((a, b) => b - a).slice(0, next.steps).reduce((a, b) => a + b, 0);
        expect(most).toBeLessThan(hitCount(next.cells));
        expect(next.lanes.flat()).toHaveLength(SPIRITS[spirit - 1]!.units);
        expect(next.offer).toHaveLength(3);
      }
  });
  it('offers three different charms not yet owned, one of which goes with an owned one', () => {
    for (const seed of seeds) {
      let s = createGame(seed, false);
      for (let i = 1; i <= 5; i++) {
        const owned = s.charms.map((c) => c.id);
        expect(new Set([...s.offer, ...owned]).size).toBe(3 + owned.length);
        const free = CHARMS.some((c) => !owned.includes(c.id) && s.cells.some((p) => p?.kind === c.kind) && matesOf(c.id).some((m) => owned.includes(m)));
        if (free) expect(s.offer.some((id) => matesOf(id).some((m) => owned.includes(m)))).toBe(true);
        expect(s.offer.every((id) => s.cells.some((p) => p?.kind === CHARM_BY_ID[id].kind))).toBe(true);
        s = step(s, { type: 'take', index: seed % 3 }).state;
        s = send({ ...s, ...board(['11']), lanes: [[{ kind: 1, n: 2 }], [], []] }).state;
      }
    }
  });
});

describe('a night', () => {
  it('replays exactly, ends, never changes a given state, and always accounts for every piece', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let s = createGame(seed, seed % 2 === 0);
      for (let i = 0; s.status === 'play' || s.status === 'offer'; i++) {
        const frozen = JSON.stringify(s);
        const lanes = [0, 1, 2].filter((l) => s.lanes[l]!.length);
        const action = s.status === 'offer' ? { type: 'take' as const, index: i % 3 } : { type: 'send' as const, lane: lanes[(i * 7 + seed) % lanes.length]! };
        const r = step(s, action);
        expect(step(s, action)).toEqual(r);
        expect(JSON.stringify(s)).toBe(frozen);
        expect(JSON.parse(JSON.stringify(r.state))).toEqual(r.state);
        const fell = r.events.flatMap((e) => (e.type === 'hit' ? e.hits.filter((x) => x.fell).map((x) => x.cell) : []));
        expect(new Set(fell).size).toBe(fell.length);
        if (r.state.spirit === s.spirit) expect(pieceCount(r.state.cells)).toBe(pieceCount(s.cells) - fell.length);
        s = r.state;
        expect(i).toBeLessThan(200);
      }
    }
  });
});
