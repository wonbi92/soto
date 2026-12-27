import { describe, expect, it } from 'vitest';
import { CHARMS, CHARM_BY_ID, SPIRITS } from '../src/content';
import {
  CELLS, CHARM_PRICE, COLS, LEAVE_COINS, ROWS, amountOf, createGame, hasMove, isPath, longestPaths, pathKind, priceNow, refill, rerollCost,
  reshuffle, scoreChain, scoreMove, scorePath, step,
  type Action, type CharmState, type GameState, type Kind,
} from '../src/core';

const [LOVE, WEALTH, STUDY, HEALTH, WARD] = [0, 1, 2, 3, 4] as const;

/** 'tie' is a level-1 tie; 'tie:3' a level-3 one. */
const row = (...ids: string[]): CharmState[] =>
  ids.map((text) => {
    const [id, level] = text.split(':');
    return { id: id!, level: Number(level ?? 1), value: 0 };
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
    expect(scoreMove({ ...s, board: mixed.map((k, i) => (i === 2 ? LOVE : k)) }, [0, 1, 2])).toMatchObject({ kind: LOVE, count: 3, health: 1, points: 30 });
  });
});

describe('each charm', () => {
  const cases: [string, Kind, number, Partial<GameState>, number[]][] = [
    ['tie', LOVE, 4, {}, [40, 9, 360]],
    ['tie:3', LOVE, 4, {}, [40, 25, 1000]],
    ['tie', WARD, 4, {}, [40, 1, 40]],
    ['vigor', HEALTH, 3, {}, [90, 1, 90]],
    ['vigor', LOVE, 3, {}, [30, 1, 30]],
    ['purse', WEALTH, 3, {}, [30, 1, 30]],
    ['scholar', STUDY, 5, {}, [50, 9, 450]],
    ['scholar', LOVE, 3, {}, [30, 1, 30]],
    ['shield', WARD, 3, {}, [30, 3, 90]],
    ['shield:2', WARD, 3, {}, [30, 4, 120]],
    ['every', WEALTH, 5, {}, [50, 6, 300]],
    ['long', LOVE, 5, {}, [50, 1, 50]],
    ['long', LOVE, 6, {}, [60, 3, 180]],
    ['devoted', WARD, 3, { prevKind: WARD }, [30, 2, 60]],
    ['devoted', LOVE, 3, { prevKind: null }, [30, 1, 30]],
    ['bridge', HEALTH, 3, {}, [30, 1, 30]],
    ['fortune', LOVE, 3, { coins: 8 }, [70, 1, 70]],
    ['granary', LOVE, 3, { coins: 19 }, [30, 1, 30]],
    ['granary', LOVE, 3, { coins: 20 }, [30, 3, 90]],
    ['brink', LOVE, 3, { steps: 1 }, [30, 3, 90]],
    ['brink', LOVE, 3, { steps: 2 }, [30, 1, 30]],
    ['nerve', LOVE, 3, { steps: 1 }, [30, 2, 60]],
    ['patience', LOVE, 3, { steps: 3 }, [30, 7, 210]],
    ['patience', LOVE, 3, { steps: 5 }, [30, 1, 30]],
    ['echo', LOVE, 3, {}, [30, 1, 30]],
    ['shadow', LOVE, 3, {}, [30, 1, 30]],
    ['line', LOVE, 3, {}, [30, 1, 30]],
  ];
  it.each(cases)('%s with luck %i × %i %j', (id, kind, count, more, expected) => {
    expect(score([id], kind, count, more)).toEqual(expected);
  });
  it('covers every charm', () => {
    expect([...new Set(cases.map((c) => c[0].split(':')[0]))].sort()).toEqual(CHARMS.map((c) => c.id).sort());
  });
  it('says its whole rule in one short line that holds the number that is applied', () => {
    for (const def of CHARMS) {
      const amount = def.base + def.up;
      expect(def.text(amount).length, def.name).toBeLessThanOrEqual(20);
      if (def.op !== 'again' && def.op !== 'bridge') expect(def.text(amount)).toMatch(new RegExp(`[+×]${amount}$`));
    }
  });
  it('purse brings coins that charms to its right already count', () => {
    expect(chain(['purse'], WEALTH, 3, { coins: 3 }).coins).toBe(6);
    expect(score(['purse', 'fortune'], WEALTH, 3, { coins: 3 })[0]).toBe(60);
    expect(score(['fortune', 'purse'], WEALTH, 3, { coins: 3 })[0]).toBe(45);
  });
});

describe('order, repeats and reasons', () => {
  it('adding before multiplying beats the reverse', () => {
    const last = { steps: 1 } as const;
    expect(score(['tie', 'brink'], LOVE, 3, last)[1]).toBe(7 * 3);
    expect(score(['brink', 'tie'], LOVE, 3, last)[1]).toBe(3 + 6);
  });
  it('echo fires its right neighbour twice, shadow the leftmost one', () => {
    expect(score(['echo', 'brink'], LOVE, 3, { steps: 1 })[1]).toBe(3 * 3);
    expect(score(['brink', 'tie', 'shadow'], LOVE, 3, { steps: 1 })[1]).toBe((3 + 6) * 3);
    const { fires } = chain(['echo', 'brink'], LOVE, 3, { steps: 1 });
    expect(fires.map((f) => [f.slot, f.via, f.op])).toEqual([[0, null, 'again'], [1, 0, 'times'], [1, null, 'times']]);
  });
  it('repeating charms repeat each other too, and never loop', () => {
    expect(chain(['tie', 'echo', 'shadow'], LOVE, 3).fires.map((f) => [f.slot, f.via])).toEqual([[0, null], [1, null], [2, 1], [0, 2], [2, null], [0, 2]]);
    expect(chain(['echo', 'shadow'], LOVE, 3).fires).toEqual([]);
  });
  it('line counts the slips to its left', () => {
    expect(score(['fortune', 'devoted', 'line'], LOVE, 3)[1]).toBe(1 + 2 * 3);
  });
  it('a charm grows once per move in which it fired, however often it fired', () => {
    const { grow } = CHARM_BY_ID.scholar!;
    expect(chain(['echo', 'scholar', 'tie'], STUDY, 3).values).toEqual([0, grow, 0]);
    expect(chain(['echo', 'scholar', 'tie'], LOVE, 3).values).toEqual([0, 0, 0]);
    expect(amountOf({ id: 'scholar', level: 2, value: 5 })).toBe(CHARM_BY_ID.scholar!.base + CHARM_BY_ID.scholar!.up + 5);
  });
  it('every slip either fires or says why not', () => {
    const b = chain(['tie', 'long', 'granary', 'devoted', 'brink'], WARD, 4, { coins: 9, prevKind: LOVE });
    expect(b.fires).toEqual([]);
    expect(b.misses).toEqual([
      { why: 'luck', kind: LOVE }, { why: 'length', need: 6, have: 4 }, { why: 'coins', need: 20, have: 9 }, { why: 'same', prev: LOVE }, { why: 'last' },
    ]);
    expect(chain(['shadow', 'patience', 'bridge', 'echo'], LOVE, 3).misses.map((m) => m!.why)).toEqual(['self', 'steps', 'bridge', 'right']);
    expect(chain(['echo', 'tie'], WARD, 3).misses.map((m) => m!.why)).toEqual(['quiet', 'luck']);
    expect(chain(['line'], WARD, 3).misses.map((m) => m!.why)).toEqual(['left']);
  });
  it('each firing carries its arithmetic, and the running numbers join up', () => {
    const b = chain(['tie', 'vigor', 'patience', 'echo', 'brink'], LOVE, 4, { steps: 1 });
    expect(b.fires[0]).toMatchObject({ units: 4, amount: 2, value: 8, before: { mult: 1 }, mult: 9 });
    let now = { points: b.basePoints, mult: 1, coins: 0 };
    for (const f of b.fires) {
      expect(f.before).toEqual(now);
      now = { points: f.points, mult: f.mult, coins: f.coins };
    }
    expect(now).toEqual({ points: b.points, mult: b.mult, coins: b.coins });
  });
  it('slips answer from the first orb on', () => {
    const s = at(['tie']);
    const cell = s.board.indexOf(LOVE);
    expect(scorePath(s, [cell]).fires).toHaveLength(1);
    expect(scoreMove(s, [cell])).toBeNull();
  });
});

describe('the stall', () => {
  it('opens before the first spirit with three charms, each firing on some ordinary first move', () => {
    for (let seed = 1; seed < 40; seed++) {
      const s: GameState = createGame(seed);
      expect(s).toMatchObject({ status: 'stall', spirit: 0, charms: [] });
      expect(new Set(s.stall!.offer).size).toBe(3);
      const again = must(s, { type: 'reroll' }).state;
      for (const state of [s, again]) {
        expect(state.stall!.offer).toHaveLength(3);
        state.stall!.offer.forEach((_, index) => {
          const ready = must(must(state, { type: 'take', index }).state, { type: 'leave' }).state;
          const best = Math.max(...longestPaths(ready.board).map((p) => scoreMove(ready, p.slice(0, 3))?.total ?? 0));
          expect(best).toBeGreaterThan(30);
        });
      }
    }
  });
  it('gives one charm free and sells the others', () => {
    const s = { ...createGame(1), coins: CHARM_PRICE };
    expect(priceNow(s)).toBe(0);
    const one = must(s, { type: 'take', index: 1 }).state;
    expect([one.coins, priceNow(one), one.stall!.offer[1]]).toEqual([CHARM_PRICE, CHARM_PRICE, null]);
    expect(step(one, { type: 'take', index: 1 }).error).toBe('bad-slot');
    const two = must(one, { type: 'take', index: 0 }).state;
    expect([two.coins, two.charms.length]).toEqual([0, 2]);
    expect(step(two, { type: 'take', index: 2 }).error).toBe('no-coins');
    expect(must(two, { type: 'leave' }).state).toMatchObject({ status: 'play', stall: null, coins: 0 });
    expect(must(s, { type: 'leave' }).state.coins).toBe(CHARM_PRICE + LEAVE_COINS);
  });
  it('a charm already owned goes up a level and keeps its growth, even with a full row', () => {
    const s = at(['tie', 'scholar', 'long', 'echo', 'nerve'], { status: 'stall', stall: { offer: ['scholar', 'every', null], free: true, rerolls: 0 } });
    s.charms[1]!.value = 12;
    const r = must(s, { type: 'take', index: 0 });
    expect(r.state.charms[1]).toEqual({ id: 'scholar', level: 2, value: 12 });
    expect(r.events[0]).toMatchObject({ type: 'took', upgraded: true, slot: 1, sentAway: null });
  });
  it('a full row needs a charm to send away; the row can be reordered', () => {
    const s = at(['tie', 'fortune', 'long', 'line', 'echo'], { status: 'stall', stall: { offer: ['brink', 'every', 'nerve'], free: true, rerolls: 0 } });
    expect(step(s, { type: 'take', index: 0 }).error).toBe('bad-slot');
    const r = must(s, { type: 'take', index: 0, replace: 1 }).state;
    expect(r.charms.map((c) => c.id)).toEqual(['tie', 'brink', 'long', 'line', 'echo']);
    expect(must(r, { type: 'order', from: 0, to: 3 }).state.charms.map((c) => c.id)).toEqual(['brink', 'long', 'line', 'tie', 'echo']);
    expect(step(r, { type: 'order', from: 0, to: 5 }).error).toBe('bad-slot');
  });
  it('rerolls cost more each time, show other charms and do not change the orbs to come', () => {
    const s: GameState = { ...at(['tie']), coins: 7, status: 'stall', moves: 5, stall: { offer: ['every', 'long', 'line'], free: true, rerolls: 0 } };
    const once = must(s, { type: 'reroll' }).state;
    expect([once.coins, rerollCost(once)]).toEqual([4, 4]);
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

  it('a charm sold out of levels is not offered again', () => {
    const s: GameState = { ...at(['bridge', 'echo', 'shadow']), status: 'stall', moves: 5, coins: 999, stall: { offer: [], free: true, rerolls: 0 } };
    let state = s;
    for (let i = 0; i < 12; i++) {
      state = must(state, { type: 'reroll' }).state;
      expect(state.stall!.offer.some((id) => ['bridge', 'echo', 'shadow'].includes(id!))).toBe(false);
    }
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
