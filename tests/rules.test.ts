import { describe, expect, it } from 'vitest';
import { CHARMS, CHARM_BY_ID, SPIRITS } from '../src/content';
import {
  CELLS, CHARM_PRICE, HAND, HEALTH, LEAVE_COINS, QUEUE, amountOf, createGame, groupOf, priceNow, reach, rerollCost, score, scorePlay, step,
  type Action, type Box, type GameState, type Kind, type Mode,
} from '../src/core';

const [LOVE, WEALTH, STUDY, , WARD] = [0, 1, 2, 3, 4] as const;
const MODES: Mode[] = ['hand', 'watch'];

/** Cells in reading order, '.' for an empty one: 'tie' is a level-1 tie, 'tie:3' a level-3 one. */
const boxOf = (text: string): Box => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return Array.from({ length: CELLS }, (_, i) => {
    const [id, level] = (words[i] ?? '.').split(':');
    return id === '.' ? null : { id: id!, level: Number(level ?? 1), value: 0 };
  });
};
type At = { coins?: number; steps?: number; taken?: number; prevKind?: Kind | null };
const go = (box: string, kind: Kind, count: number, at: At = {}, health = kind === HEALTH ? count : 0) =>
  score({ box: boxOf(box), coins: 0, steps: 5, taken: 0, prevKind: null, ...at }, { kind, count, health });
const nums = (...args: Parameters<typeof go>) => {
  const b = go(...args);
  return [b.points, b.mult, b.total];
};
const on = (mode: Mode, box = '', more: Partial<GameState> = {}): GameState => ({ ...step(createGame(1, mode), { type: 'leave' }).state, coins: 0, box: boxOf(box), ...more });
const must = (s: GameState, a: Action) => {
  const r = step(s, a);
  expect(r.error).toBeUndefined();
  return r;
};
const anyMove = (s: GameState): Action => (s.mode === 'watch' ? { type: 'next' } : { type: 'play', kind: s.hand[0]! });

describe('each charm, alone in the middle cell', () => {
  const cases: [string, Kind, number, At, number[]][] = [
    ['tie', LOVE, 4, {}, [40, 9, 360]],
    ['tie:3', LOVE, 4, {}, [40, 25, 1000]],
    ['tie', WARD, 4, {}, [40, 1, 40]],
    ['vigor', HEALTH, 3, {}, [90, 1, 90]],
    ['purse', WEALTH, 3, {}, [30, 1, 30]],
    ['scholar', STUDY, 5, {}, [50, 5, 250]],
    ['scholar', LOVE, 3, {}, [30, 1, 30]],
    ['shield', WARD, 1, {}, [10, 3, 30]],
    ['every', WEALTH, 5, {}, [50, 6, 300]],
    ['many', LOVE, 4, {}, [40, 1, 40]],
    ['many', LOVE, 5, {}, [50, 5, 250]],
    ['devoted', WARD, 3, { prevKind: WARD }, [30, 2, 60]],
    ['devoted', LOVE, 3, {}, [30, 1, 30]],
    ['bridge', HEALTH, 3, {}, [30, 1, 30]],
    ['fortune', LOVE, 3, { coins: 8 }, [70, 1, 70]],
    ['granary', LOVE, 3, { coins: 14 }, [30, 1, 30]],
    ['granary', LOVE, 3, { coins: 15 }, [30, 3, 90]],
    ['brink', LOVE, 3, { steps: 1 }, [30, 3, 90]],
    ['brink', LOVE, 3, { steps: 2 }, [30, 1, 30]],
    ['nerve', LOVE, 3, { steps: 1 }, [30, 2, 60]],
    ['patience', LOVE, 3, { taken: 2 }, [30, 5, 150]],
    ['echo', LOVE, 3, {}, [30, 1, 30]],
    ['shadow', LOVE, 3, {}, [30, 1, 30]],
    ['stair', LOVE, 3, {}, [30, 1, 30]],
    ['touch', LOVE, 3, {}, [30, 1, 30]],
    ['gap', LOVE, 3, {}, [70, 1, 70]],
    ['line', LOVE, 3, {}, [30, 1, 30]],
  ];
  it.each(cases)('%s with luck %i × %i %j', (id, kind, count, at, expected) => {
    expect(nums(`. . . . ${id}`, kind, count, at)).toEqual(expected);
  });
  it('covers every charm', () => {
    expect([...new Set(cases.map((c) => c[0].split(':')[0]))].sort()).toEqual(CHARMS.map((c) => c.id).sort());
  });
  it('says its whole rule in one short line that holds the number that is applied', () => {
    for (const def of CHARMS) {
      const amount = def.base + def.up;
      expect(def.text(amount).length, def.name).toBeLessThanOrEqual(20);
      if (def.up) expect(def.text(amount)).toMatch(new RegExp(`[+×]${amount}$`));
    }
  });
});

describe('the nine cells', () => {
  it('know their neighbours, and never look past an edge', () => {
    expect(reach({ on: 'right' }, 4)).toEqual([5]);
    expect(reach({ on: 'right' }, 5)).toEqual([]);
    expect(reach({ on: 'below' }, 7)).toEqual([]);
    expect(reach({ on: 'above' }, 7)).toEqual([4]);
    expect(reach({ on: 'touch' }, 4)).toEqual([1, 3, 5, 7]);
    expect(reach({ on: 'gaps' }, 0)).toEqual([1, 3]);
    expect(reach({ on: 'line' }, 4)).toEqual([3, 5]);
    expect(reach({ on: 'coins' }, 4)).toEqual([]);
  });
  it('fire in reading order: adding before multiplying beats the reverse', () => {
    expect(nums('tie . . brink', LOVE, 3, { steps: 1 })[1]).toBe(7 * 3);
    expect(nums('brink . . tie', LOVE, 3, { steps: 1 })[1]).toBe(3 + 6);
  });
  it('echo repeats the charm to its right, but not across the end of a row; shadow the one below', () => {
    expect(nums('echo brink', LOVE, 3, { steps: 1 })[1]).toBe(9);
    expect(go('. . echo brink', LOVE, 3, { steps: 1 })).toMatchObject({ mult: 3, misses: [null, null, { why: 'right' }, ...Array(6).fill(null)] });
    const { fires, mult } = go('. shadow . . brink', LOVE, 3, { steps: 1 });
    expect(mult).toBe(9);
    expect(fires.map((f) => [f.slot, f.via, f.op])).toEqual([[1, null, 'again'], [4, 1, 'times'], [4, null, 'times']]);
  });
  it('repeating charms can repeat each other, and always end', () => {
    // The shadow in the first cell sends the echo below it, which sends the tie.
    expect(go('shadow . . echo tie', LOVE, 1).fires.map((f) => [f.slot, f.via])).toEqual([[0, null], [3, 0], [4, 3], [3, null], [4, 3], [4, null]]);
    expect(go('echo shadow . . echo', LOVE, 3).fires).toEqual([]);
  });
  it('stair needs the charm above to have fired', () => {
    expect(nums('tie . . stair', LOVE, 1)[1]).toBe(3 * 2);
    expect(go('tie . . stair', WARD, 1).misses[3]).toEqual({ why: 'quiet' });
    expect(go('. tie . stair', LOVE, 1).misses[3]).toEqual({ why: 'above' });
  });
  it('touch counts charms around it, gap the empty cells: a hole changes both', () => {
    expect(nums('. tie . purse touch vigor', WARD, 1)[1]).toBe(1 + 3 * 2);
    expect(nums('. tie . purse gap vigor', WARD, 1)[0]).toBe(10 + 10);
    expect(go('. tie . purse gap vigor . tie', WARD, 1).misses[4]).toEqual({ why: 'gaps' });
  });
  it('line needs its three cells full', () => {
    expect(nums('tie line purse', WARD, 1)[1]).toBe(2);
    expect(go('tie line . purse', WARD, 1).misses[1]).toEqual({ why: 'line', have: 2 });
  });
});

describe('scoring', () => {
  it('every charm either fires or says why not', () => {
    const b = go('tie many granary devoted brink patience bridge touch:2 echo', WARD, 4, { coins: 9, prevKind: LOVE });
    expect(b.misses).toEqual([
      { why: 'luck', kind: LOVE }, { why: 'count', need: 5, have: 4 }, { why: 'coins', need: 15, have: 9 }, { why: 'same', prev: LOVE }, { why: 'last' },
      { why: 'steps' }, { why: 'bridge' }, null, { why: 'right' },
    ]);
  });
  it('each firing carries its arithmetic, and the running numbers join up', () => {
    const b = go('tie purse patience echo brink fortune', LOVE, 4, { steps: 1, taken: 4, coins: 3 });
    expect(b.fires[0]).toMatchObject({ units: 4, amount: 2, value: 8, before: { mult: 1 }, mult: 9 });
    let now = { points: b.basePoints, mult: 1, coins: 3 };
    for (const f of b.fires) {
      expect(f.before).toEqual(now);
      now = { points: f.points, mult: f.mult, coins: f.coins };
    }
    expect(now).toEqual({ points: b.points, mult: b.mult, coins: b.coins });
  });
  it('coins brought in count for the charms after', () => {
    expect(nums('purse fortune', WEALTH, 3, { coins: 3 })[0]).toBe(60);
    expect(nums('fortune purse', WEALTH, 3, { coins: 3 })[0]).toBe(45);
  });
  it('a charm grows once per move in which it fired, however often it fired', () => {
    const { grow, base, up } = CHARM_BY_ID.scholar!;
    expect(go('echo scholar', STUDY, 3).values.slice(0, 2)).toEqual([0, grow]);
    expect(go('echo scholar', LOVE, 3).values.slice(0, 2)).toEqual([0, 0]);
    expect(amountOf({ id: 'scholar', level: 2, value: 5 })).toBe(base + up + 5);
  });
});

describe('playing from the hand', () => {
  const hand: Kind[] = [LOVE, HEALTH, LOVE, WARD, HEALTH, LOVE];
  it('sends out every orb of the luck, keeps the rest and fills up from the visible queue', () => {
    const s = on('hand', '', { hand, queue: [STUDY, WEALTH, LOVE] });
    const r = must(s, { type: 'play', kind: LOVE });
    expect(r.events[0]).toMatchObject({ type: 'scored', breakdown: { kind: LOVE, count: 3, total: 30 } });
    expect(r.state.hand).toEqual([HEALTH, WARD, HEALTH, STUDY, WEALTH, LOVE]);
    expect(r.state.queue).toHaveLength(QUEUE);
    expect(r.state).toMatchObject({ steps: s.steps - 1, moves: s.moves + 1, prevKind: LOVE });
    expect(must(s, { type: 'play', kind: WARD }).state.hand).toHaveLength(HAND);
  });
  it('refuses a luck that is not there, and the other mode', () => {
    expect(step(on('hand', '', { hand }), { type: 'play', kind: STUDY }).error).toBe('no-orbs');
    expect(step(on('hand'), { type: 'next' }).error).toBe('not-now');
    expect(step(on('watch'), { type: 'play', kind: LOVE }).error).toBe('not-now');
  });
  it('with a bridging charm, health orbs go out with any luck and count as health', () => {
    const s = on('hand', 'bridge tie vigor', { hand });
    expect(groupOf(s, LOVE)).toEqual({ kind: LOVE, count: 5, health: 2 });
    expect(groupOf(s, HEALTH)).toEqual({ kind: HEALTH, count: 2, health: 2 });
    expect(scorePlay(s, LOVE)).toMatchObject({ points: 50 + 40, mult: 1 + 3 * 2 });
    expect(must(s, { type: 'play', kind: LOVE }).state.hand.slice(0, 1)).toEqual([WARD]);
  });
});

describe('looking on', () => {
  it('lays out one group per step before the stall, and sends out exactly those', () => {
    let s = createGame(7, 'watch');
    expect(s.plan).toHaveLength(SPIRITS[0]!.steps);
    expect(createGame(7, 'watch').plan).toEqual(s.plan);
    const { plan } = s;
    s = { ...must(s, { type: 'leave' }).state, left: 1e9 };
    for (const group of plan) {
      const r = must(s, { type: 'next' });
      expect(r.events[0]).toMatchObject({ breakdown: group });
      s = r.state;
    }
    expect(s.status).toBe('lost');
  });
  it('fixes the box from the first step until the spirit is gone', () => {
    const s = on('watch', 'tie', { left: 1e9 });
    const swap: Action = { type: 'swap', from: 0, to: 4 };
    expect(step(s, swap).error).toBeUndefined();
    const under = must(s, { type: 'next' }).state;
    expect(step(under, swap).error).toBe('not-now');
    const gone = must({ ...under, left: 1 }, { type: 'next' }).state;
    expect(step(gone, swap).error).toBeUndefined();
  });
  it('never offers charms that need a hand', () => {
    let s: GameState = { ...createGame(3, 'watch'), coins: 9999, moves: 5 };
    for (let i = 0; i < 40; i++) {
      s = must(s, { type: 'reroll' }).state;
      expect(s.stall!.offer).not.toContain('bridge');
    }
  });
});

describe('the stall', () => {
  it.each(MODES)('opens (%s) with three charms that each fire in one of the first moves, after a reroll too', (mode) => {
    for (let seed = 1; seed < 60; seed++) {
      const s = createGame(seed, mode);
      expect(s).toMatchObject({ status: 'stall', spirit: 0 });
      for (const state of [s, must(s, { type: 'reroll' }).state]) {
        expect(new Set(state.stall!.offer).size).toBe(3);
        state.stall!.offer.forEach((_, index) => {
          const ready = must(must(state, { type: 'take', index }).state, { type: 'leave' }).state;
          const totals =
            mode === 'hand'
              ? ready.hand.map((k) => scorePlay(ready, k)!)
              : ready.plan.map((g) => score({ ...ready, taken: 0 }, g));
          expect(totals.some((b) => b.total > b.basePoints)).toBe(true);
        });
      }
    }
  });
  it('gives one charm free into the first empty cell or a chosen one, and sells the others', () => {
    const s = { ...createGame(1), coins: CHARM_PRICE };
    const one = must(s, { type: 'take', index: 1 }).state;
    expect([one.coins, priceNow(one), one.stall!.offer[1], one.box[0]!.id]).toEqual([CHARM_PRICE, CHARM_PRICE, null, s.stall!.offer[1]]);
    expect(step(one, { type: 'take', index: 1 }).error).toBe('bad-slot');
    expect(step(one, { type: 'take', index: 0, slot: 0 }).error).toBe('bad-slot');
    const two = must(one, { type: 'take', index: 0, slot: 8 }).state;
    expect([two.coins, two.box[8]!.id]).toEqual([0, s.stall!.offer[0]]);
    expect(step(two, { type: 'take', index: 2 }).error).toBe('no-coins');
    expect(must(s, { type: 'leave' }).state.coins).toBe(CHARM_PRICE + LEAVE_COINS);
  });
  const full = 'tie scholar many line echo touch gap vigor purse';
  const open = (offer: (string | null)[]): Partial<GameState> => ({ status: 'stall', moves: 5, coins: 999, stall: { offer, free: true, rerolls: 0 } });
  it('a charm already owned goes up a level and keeps its growth, even in a full box', () => {
    const s = on('hand', full, open(['scholar', 'every', null]));
    s.box[1]!.value = 12;
    const r = must(s, { type: 'take', index: 0 });
    expect(r.state.box[1]).toEqual({ id: 'scholar', level: 2, value: 12 });
    expect(r.events[0]).toMatchObject({ type: 'took', upgraded: true, slot: 1, sentAway: null });
  });
  it('a full box needs a charm to send away', () => {
    const s = on('hand', full, open(['brink', 'every', 'nerve']));
    expect(step(s, { type: 'take', index: 0 }).error).toBe('bad-slot');
    const r = must(s, { type: 'take', index: 0, slot: 3 });
    expect(r.state.box[3]!.id).toBe('brink');
    expect(r.events[0]).toMatchObject({ sentAway: 'line' });
  });
  it('charms move to an empty cell or change places', () => {
    const s = on('hand', 'tie many');
    expect(must(s, { type: 'swap', from: 0, to: 8 }).state.box.map((c) => c?.id ?? null)).toEqual([null, 'many', ...Array(6).fill(null), 'tie']);
    expect(must(s, { type: 'swap', from: 0, to: 1 }).state.box.slice(0, 2).map((c) => c!.id)).toEqual(['many', 'tie']);
    expect(step(s, { type: 'swap', from: 5, to: 0 }).error).toBe('bad-slot');
    expect(step(s, { type: 'swap', from: 0, to: 9 }).error).toBe('bad-slot');
  });
  it('rerolls cost more each time, show other charms, and do not change the orbs to come', () => {
    const s = on('hand', 'tie', { ...open(['every', 'many', 'line']), coins: 7 });
    const once = must(s, { type: 'reroll' }).state;
    expect([once.coins, rerollCost(once)]).toEqual([4, 4]);
    expect(once.stall!.offer.some((id) => s.stall!.offer.includes(id))).toBe(false);
    const twice = must(once, { type: 'reroll' }).state;
    expect(step(twice, { type: 'reroll' }).error).toBe('no-coins');
    const [a, b] = [s, twice].map((x) => must(must(x, { type: 'leave' }).state, { type: 'play', kind: x.hand[0]! }).state);
    expect([a!.hand, a!.queue]).toEqual([b!.hand, b!.queue]);
  });
  it('a charm without further levels is not offered again', () => {
    let s = on('hand', 'bridge echo shadow', open([]));
    for (let i = 0; i < 25; i++) {
      s = must(s, { type: 'reroll' }).state;
      expect(s.stall!.offer.some((id) => ['bridge', 'echo', 'shadow'].includes(id!))).toBe(false);
    }
  });
});

describe.each(MODES)('a night (%s)', (mode) => {
  it('is replayed exactly from its seed, and given states stay untouched', () => {
    const play = () => {
      let s = createGame(42, mode);
      const trail: string[] = [];
      for (let i = 0; i < 80 && (s.status === 'play' || s.status === 'stall'); i++) {
        const frozen = JSON.stringify(s);
        const action: Action = s.status === 'play' ? anyMove(s) : s.stall!.free && s.box.includes(null) ? { type: 'take', index: i % 3 } : { type: 'leave' };
        const r = must(s, action);
        const scored = r.events.find((e) => e.type === 'scored');
        if (action.type === 'play' && scored?.type === 'scored') expect(scored.breakdown).toEqual(scorePlay(s, action.kind));
        expect(JSON.stringify(s)).toBe(frozen);
        expect(JSON.parse(JSON.stringify(r.state))).toEqual(r.state);
        s = r.state;
        trail.push(JSON.stringify(s));
      }
      return trail;
    };
    expect(play()).toEqual(play());
    expect(createGame(1, mode)).not.toEqual({ ...createGame(2, mode), seed: 1 });
  });
  it('banishing pays by the steps left and opens the stall for the next spirit', () => {
    const s = on(mode, '', { left: 5 });
    const r = must(s, anyMove(s));
    expect(r.state).toMatchObject({ status: 'stall', coins: 3 + 4, spirit: 1, left: SPIRITS[1]!.luck[mode], steps: SPIRITS[1]!.steps });
    expect(step(r.state, anyMove(r.state)).error).toBe('not-now');
  });
  it('is lost when the spirit reaches the gate and won after the ninth', () => {
    let s = on(mode, '', { left: 1e9 });
    while (s.status === 'play') s = must(s, anyMove(s)).state;
    expect(s).toMatchObject({ status: 'lost', steps: 0, moves: SPIRITS[0]!.steps });
    const last = on(mode, '', { spirit: 8, left: 1, steps: SPIRITS[8]!.steps, plan: Array(6).fill({ kind: LOVE, count: 2, health: 0 }) });
    expect(must(last, anyMove(last)).state).toMatchObject({ status: 'won', stall: null });
  });
});
