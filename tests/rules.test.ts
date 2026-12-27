import { describe, expect, it } from 'vitest';
import { CHARMS, CHARM_BY_ID, SPIRITS } from '../src/content';
import {
  CELLS, CHARM_PRICE, COLS, LEAVE_COINS, ROWS, createGame, hasMove, isPath, levelsOf, longestPaths, pathKind, priceNow, refill, rerollCost,
  reshuffle, scoreChain, scoreMove, step,
  type Action, type CharmState, type GameState, type Kind,
} from '../src/core';

const [LOVE, WEALTH, STUDY, HEALTH, WARD] = [0, 1, 2, 3, 4] as const;

/** 'tie' is a level-1 tie; 'tie:3' a level-3 one. */
const row = (...ids: string[]): CharmState[] =>
  ids.map((text) => {
    const [id, level] = text.split(':');
    return { id: id!, level: Number(level ?? 1), value: CHARM_BY_ID[id!]!.start };
  });
/** On the path, past the opening stall. */
const at = (ids: string[], more: Partial<GameState> = {}): GameState => ({
  ...step(createGame(1), { type: 'leave' }).state, coins: 0, charms: row(...ids), ...more,
});
const chain = (ids: string[], kind: Kind, count: number, more: Partial<GameState> = {}, health?: number) => {
  const s = at(ids, more);
  return scoreChain({ ...s, taken: SPIRITS[s.spirit]!.steps - s.steps }, kind, count, health);
};
const score = (...args: Parameters<typeof chain>) => {
  const b = chain(...args);
  return [b.points, b.mult, b.total];
};
const firstPath = (s: GameState) => longestPaths(s.board).find((p) => p.length >= 3)!.slice(0, 3);
const must = (s: GameState, a: Action) => {
  const r = step(s, a);
  expect(r.error).toBeUndefined();
  return r;
};
const move = (s: GameState) => must(s, { type: 'move', path: firstPath(s) });

describe('paths', () => {
  const board = createGame(3).board.map((k, i) => (i < COLS ? LOVE : k === LOVE ? WARD : k)) as Kind[];
  it('accepts only touching, unrepeated, same-luck paths of 3 or more', () => {
    expect(isPath(board, [0, 1, 2])).toBe(true);
    expect(isPath(board, [0, 1])).toBe(false);
    expect(isPath(board, [0, 1, 0])).toBe(false);
    expect(isPath(board, [0, 2, 3])).toBe(false);
    expect(isPath(board, [5, 6, 7])).toBe(false);
    expect(step(at([]), { type: 'move', path: [0] }).error).toBe('bad-path');
  });
  it('with a bridging charm, health orbs link with any one luck', () => {
    const mixed = [...board] as Kind[];
    mixed[1] = HEALTH;
    expect(isPath(mixed, [0, 1, 2])).toBe(false);
    expect(isPath(mixed, [0, 1, 2], true)).toBe(true);
    expect(pathKind(mixed, [1, 0, 2], true)).toBe(LOVE);
    mixed[2] = WARD;
    expect(isPath(mixed, [0, 1, 2], true)).toBe(false);
    const s = at(['bridge'], { board: mixed });
    expect(scoreMove({ ...s, board: mixed.map((k, i) => (i === 2 ? LOVE : k)) }, [0, 1, 2])).toMatchObject({ kind: LOVE, count: 3, points: 40 });
  });
});

describe('each charm', () => {
  const cases: [string, Kind, number, Partial<GameState>, number[]][] = [
    ['tie', LOVE, 4, {}, [40, 9, 360]],
    ['tie:3', LOVE, 4, {}, [40, 25, 1000]],
    ['tie', WARD, 4, {}, [40, 1, 40]],
    ['devoted', WARD, 3, { prevKind: WARD }, [30, 2, 60]],
    ['devoted', LOVE, 3, { prevKind: null }, [30, 1, 30]],
    ['dye', LOVE, 3, {}, [30, 1, 30]],
    ['kin', LOVE, 3, {}, [30, 2, 60]],
    ['kin', WARD, 3, {}, [30, 1, 30]],
    ['purse', WEALTH, 3, {}, [30, 1, 30]],
    ['fortune', LOVE, 3, { coins: 8 }, [70, 1, 70]],
    ['granary', LOVE, 3, { coins: 14 }, [30, 1, 30]],
    ['granary', LOVE, 3, { coins: 30 }, [30, 3, 90]],
    ['spender', LOVE, 3, { spent: 9 }, [30, 10, 300]],
    ['echo', LOVE, 3, {}, [30, 3, 90]],
    ['shadow:2', LOVE, 3, {}, [30, 5, 150]],
    ['scholar', STUDY, 3, {}, [30, 4, 120]],
    ['scholar', LOVE, 3, {}, [30, 1, 30]],
    ['snowball', LOVE, 3, {}, [30, 1, 30]],
    ['long', LOVE, 6, {}, [60, 1, 60]],
    ['long', LOVE, 7, {}, [70, 3, 210]],
    ['beyond', LOVE, 5, {}, [50, 7, 350]],
    ['bridge', HEALTH, 3, {}, [60, 1, 60]],
    ['brink', LOVE, 3, { steps: 1 }, [30, 4, 120]],
    ['brink', LOVE, 3, { steps: 2 }, [30, 1, 30]],
    ['patience', LOVE, 3, { steps: 3 }, [30, 7, 210]],
    ['nerve', LOVE, 3, {}, [30, 2, 60]],
  ];
  it.each(cases)('%s with luck %i × %i %j', (id, kind, count, more, expected) => {
    expect(score([id], kind, count, more)).toEqual(expected);
  });
  it('covers every charm', () => {
    expect([...new Set(cases.map((c) => c[0].split(':')[0]))].sort()).toEqual(CHARMS.map((c) => c.id).sort());
  });
  it('says what it does: the sentence holds the number that is applied', () => {
    expect(CHARM_BY_ID.tie!.text(3)).toContain('[6]');
    expect(CHARM_BY_ID.brink!.text(2)).toContain('[5]를');
    expect(CHARM_BY_ID.devoted!.text(2)).toContain('[3]을');
  });
  it('purse brings coins that charms to its right already count', () => {
    expect(chain(['purse'], WEALTH, 3, { coins: 3 }).coins).toBe(5);
    expect(score(['purse', 'tie', 'fortune'], WEALTH, 3, { coins: 3 })[0]).toBe(55);
    expect(score(['fortune', 'tie', 'purse'], WEALTH, 3, { coins: 3 })[0]).toBe(45);
  });
  it('dye colours the first orbs that fall in, and the orbs after them stay what they were', () => {
    const s = at(['dye']);
    const path = firstPath(s);
    const plain = refill(s.board, path, s.seed, s.drawn);
    const dyed = must(s, { type: 'move', path }).state;
    const kind = s.board[path[0]!]!;
    const fresh = plain.falls.flatMap((f, cell) => (f > Math.floor(cell / COLS) ? [cell] : []));
    expect(fresh).toHaveLength(3);
    expect(fresh.filter((c) => dyed.board[c] === kind).length).toBeGreaterThanOrEqual(2);
    expect(dyed.drawn).toBe(plain.drawn);
  });
});

describe('order, repeats and sets', () => {
  it('adding before multiplying beats the reverse', () => {
    const last = { steps: 1 } as const;
    expect(score(['tie', 'brink'], LOVE, 3, last)[1]).toBe(7 * 4);
    expect(score(['brink', 'tie'], LOVE, 3, last)[1]).toBe(4 + 6);
  });
  it('echo fires its right neighbour twice, shadow the leftmost one', () => {
    expect(score(['echo', 'brink'], LOVE, 3, { steps: 1 })[1]).toBe(3 * 4 * 4);
    expect(score(['brink', 'shadow'], LOVE, 3, { steps: 1 })[1]).toBe((4 + 2) * 4);
    const { fires } = chain(['echo', 'brink'], LOVE, 3, { steps: 1 });
    expect(fires.map((f) => [f.slot, f.via, f.op])).toEqual([[0, null, 'again'], [1, 0, 'times'], [1, null, 'times']]);
  });
  it('repeating charms do not repeat each other', () => {
    expect(chain(['echo', 'shadow'], LOVE, 3).fires.map((f) => f.slot)).toEqual([0, 1]);
  });
  it('growth happens at every firing', () => {
    const b = chain(['echo', 'tie', 'scholar', 'dye', 'purse'], STUDY, 3);
    expect(b.values[2]).toBe(3);
    expect(chain(['scholar', 'tie', 'shadow'], STUDY, 3).values[0]).toBe(6);
  });
  it('snowball counts earlier firings; kin counts charms of the luck just linked', () => {
    expect(score(['nerve', 'tie', 'snowball'], LOVE, 3)[1]).toBe(2 + 6 + 3 * 2);
    expect(score(['tie', 'echo', 'kin'], LOVE, 3)[1]).toBe((1 + 6 + 2) * 4 * 4);
  });
  it('neighbours of one luck raise each other by a level', () => {
    expect(levelsOf(row('tie', 'kin', 'dye', 'echo', 'devoted'))).toEqual([2, 3, 2, 1, 1]);
    expect(levelsOf(row('tie:2', 'echo', 'kin'))).toEqual([2, 1, 1]);
    expect(score(['tie', 'dye'], LOVE, 3)[1]).toBe(1 + 12);
    expect(score(['tie', 'echo', 'dye'], LOVE, 3)[1]).toBe(1 + 6 + 2);
  });
});

describe('the stall', () => {
  it('opens before the first spirit with three charms that work alone', () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = createGame(seed);
      expect(s).toMatchObject({ status: 'stall', spirit: 0, charms: [] });
      expect(new Set(s.stall!.offer).size).toBe(3);
      expect(s.stall!.offer.every((id) => CHARM_BY_ID[id!]!.opener)).toBe(true);
    }
  });
  it('gives one charm free and sells the others', () => {
    const s = { ...createGame(1), coins: CHARM_PRICE };
    expect(priceNow(s)).toBe(0);
    const one = must(s, { type: 'take', index: 1 }).state;
    expect([one.coins, one.spent, priceNow(one), one.stall!.offer[1]]).toEqual([CHARM_PRICE, 0, CHARM_PRICE, null]);
    expect(step(one, { type: 'take', index: 1 }).error).toBe('bad-slot');
    const two = must(one, { type: 'take', index: 0 }).state;
    expect([two.coins, two.spent, two.charms.length]).toEqual([0, CHARM_PRICE, 2]);
    expect(step(two, { type: 'take', index: 2 }).error).toBe('no-coins');
    expect(must(two, { type: 'leave' }).state).toMatchObject({ status: 'play', stall: null, coins: 0 });
    expect(must(s, { type: 'leave' }).state.coins).toBe(CHARM_PRICE + LEAVE_COINS);
  });
  it('a charm already owned goes up a level and keeps its growth, even with a full row', () => {
    const s = at(['tie', 'scholar', 'long', 'echo', 'nerve'], { status: 'stall', stall: { offer: ['scholar', 'dye', null], free: true, rerolls: 0 } });
    s.charms[1]!.value = 12;
    const r = must(s, { type: 'take', index: 0 });
    expect(r.state.charms[1]).toEqual({ id: 'scholar', level: 2, value: 12 });
    expect(r.events[0]).toMatchObject({ type: 'took', upgraded: true, slot: 1, sentAway: null });
  });
  it('a full row needs a charm to send away; the row can be reordered', () => {
    const s = at(['tie', 'fortune', 'long', 'kin', 'echo'], { status: 'stall', stall: { offer: ['brink', 'dye', 'nerve'], free: true, rerolls: 0 } });
    expect(step(s, { type: 'take', index: 0 }).error).toBe('bad-slot');
    const r = must(s, { type: 'take', index: 0, replace: 1 }).state;
    expect(r.charms.map((c) => c.id)).toEqual(['tie', 'brink', 'long', 'kin', 'echo']);
    expect(must(r, { type: 'order', from: 0, to: 3 }).state.charms.map((c) => c.id)).toEqual(['brink', 'long', 'kin', 'tie', 'echo']);
    expect(step(r, { type: 'order', from: 0, to: 5 }).error).toBe('bad-slot');
  });
  it('rerolls cost more each time, show other charms and do not change the orbs to come', () => {
    const s = { ...createGame(4), coins: 7 };
    const once = must(s, { type: 'reroll' }).state;
    expect([once.coins, once.spent, rerollCost(once)]).toEqual([4, 3, 4]);
    expect(once.stall!.offer.some((id) => s.stall!.offer.includes(id))).toBe(false);
    const twice = must(once, { type: 'reroll' }).state;
    expect(step(twice, { type: 'reroll' }).error).toBe('no-coins');
    const [a, b] = [s, twice].map((x) => move(must(x, { type: 'leave' }).state).state);
    expect(a!.board).toEqual(b!.board);
  });
});

describe('a night', () => {
  it('is replayed exactly from its seed, previews are exact, and given states stay untouched', () => {
    const play = () => {
      let s = createGame(42);
      const trail: string[] = [];
      for (let i = 0; i < 60 && (s.status === 'play' || s.status === 'stall'); i++) {
        const frozen = JSON.stringify(s);
        const action: Action = s.status === 'play' ? { type: 'move', path: firstPath(s) } : s.stall!.free && s.charms.length < 5 ? { type: 'take', index: i % 3 } : { type: 'leave' };
        const preview = action.type === 'move' ? scoreMove(s, action.path) : null;
        const r = must(s, action);
        const scored = r.events.find((e) => e.type === 'scored');
        if (scored?.type === 'scored') expect(scored.breakdown).toEqual(preview);
        expect(JSON.stringify(s)).toBe(frozen);
        expect(JSON.parse(JSON.stringify(r.state))).toEqual(r.state);
        s = r.state;
        trail.push(JSON.stringify(s));
      }
      return trail;
    };
    expect(play()).toEqual(play());
    expect(createGame(1).board).not.toEqual(createGame(2).board);
  });

  it('orbs fall straight down and new ones enter at the top', () => {
    const { board } = createGame(5);
    const col = Array.from({ length: ROWS }, (_, r) => board[r * COLS]!);
    const r = refill(board, [2 * COLS, 3 * COLS, 4 * COLS], 5, CELLS);
    expect([3, 4].map((i) => r.board[i * COLS])).toEqual(col.slice(0, 2));
    expect(r.board[5 * COLS]).toBe(col[5]);
    expect([0, 1, 2, 3, 4, 5].map((i) => r.falls[i * COLS])).toEqual([3, 3, 3, 3, 3, 0]);
    expect(r.drawn).toBe(CELLS + 3);
  });

  it('reshuffles a board without moves, keeping its orbs', () => {
    const dead = Array.from({ length: CELLS }, (_, i) => ((i % COLS) + 2 * Math.floor(i / COLS)) % 5) as Kind[];
    expect(hasMove(dead)).toBe(false);
    expect(hasMove(dead, true)).toBe(true);
    const r = reshuffle(dead, 9, 0);
    expect(hasMove(r.board)).toBe(true);
    expect([...r.board].sort()).toEqual([...dead].sort());
    // Without the bridging charm the same board is shuffled on leaving the stall.
    const s: GameState = { ...createGame(1), board: dead };
    expect(must(s, { type: 'leave' }).events.map((e) => e.type)).toEqual(['left', 'shuffled']);
  });

  it('banishing pays by the steps left and opens the stall for the next spirit', () => {
    const r = move(at([], { spirit: 2, left: 5, steps: 4 }));
    expect(r.state).toMatchObject({ status: 'stall', coins: 6, spirit: 3, left: SPIRITS[3]!.luck, steps: SPIRITS[3]!.steps });
    expect(step(r.state, { type: 'move', path: firstPath(r.state) }).error).toBe('not-now');
  });

  it('nerve grows only when the spirit falls on its last step', () => {
    expect(move(at(['nerve:2'], { left: 5, steps: 2 })).state.charms[0]!.value).toBe(2);
    expect(move(at(['nerve:2'], { left: 5, steps: 1 })).state.charms[0]!.value).toBe(4);
  });

  it('is lost when the spirit reaches the gate and won after the ninth', () => {
    let s = at([], { left: 1e9 });
    for (let i = 0; i < SPIRITS[0]!.steps; i++) s = move(s).state;
    expect(s).toMatchObject({ status: 'lost', steps: 0 });
    expect(s.best!.total).toBe(30);
    const r = move(at([], { spirit: 8, left: 1, steps: 1 }));
    expect(r.state).toMatchObject({ status: 'won', stall: null });
  });
});
