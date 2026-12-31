import { copy, newGame, offer, pick, play, throwBeans, tick, COLS, DEEP, MATCH } from '../core/game';
import { mix, seeded } from '../core/rng';
import { SPECS, sideKey } from '../core/specs';
import type { Event, Game, Key, Luck, Row, Shape, Slots } from '../core/types';
import { SHAPES, makeWave } from '../core/wave';

type Rnd = (n: number) => number;
export type Aim = 'random' | 'plain' | 'good';
export type Pick = 'random' | 'fit' | 'colour' | 'shape' | 'anti';

const randomAim = (rnd: Rnd): number => rnd(1301) - 650;

/** At the lowest 액, more or less, as a person would without knowing where the beans go next. */
export function plainAim(g: Game, rnd: Rnd): number {
  let cell = -1;
  for (let c = COLS * DEEP - 1; c >= 0 && cell < 0; c--) if (g.grid[c]) cell = c;
  const line = Math.floor(cell / COLS);
  const cols = [...Array(COLS).keys()].filter((x) => g.grid[line * COLS + x]);
  const x = (cols[rnd(cols.length)] ?? 3) + 0.5;
  return Math.round((Math.atan2(x - 3.5, 6.75 - line - 0.5) * 1800) / Math.PI) + rnd(101) - 50;
}

/** Tries a spread of angles to the very end and keeps the best: better than any person. */
export function goodAim(g: Game, tries = 15): number {
  let best = 0;
  let top = -Infinity;
  for (let i = 0; i < tries; i++) {
    const aim = Math.round(-650 + (1300 * i) / (tries - 1));
    const s = copy(g);
    play(s, aim);
    // What is left hurts more the lower it hangs.
    const left = s.grid.reduce((sum, a, c) => sum + (a ? (a.hp + 0.5) * 1.6 ** Math.floor(c / COLS) : 0), 0);
    if (-left > top) { top = -left; best = aim; }
  }
  return best;
}

/** Wear per throw of each pair of slots against each shape, luck colours aside: measured, not guessed. */
let table: Record<Key, Record<Shape, number>> | null = null;
export function measure(seeds = 60): Record<Key, Record<Shape, number>> {
  if (table) return table;
  const all: Record<Key, Record<Shape, number>> = {};
  for (const key of Object.keys(SPECS)) {
    all[key] = { pillar: 0, wide: 0, lump: 0, loose: 0 };
    for (const shape of SHAPES) {
      let sum = 0;
      for (let n = 0; n < seeds; n++) {
        const g = field(shape, n);
        const [a, b] = [...key].map(Number) as Luck[];
        g.slots = [a ?? null, b ?? null, null, null];
        const rnd = seeded(mix(n, 77));
        // Neutral colours: a luck the beans do not carry.
        const other = ([0, 1, 2, 3, 4] as Luck[]).find((k) => !key.includes(String(k)))!;
        g.grid.forEach((t) => { if (t) t.luck = other; });
        // Wear low down is worth more than wear up high; that is what keeps the house.
        const out: Event[] = [];
        play(g, plainAim(g, rnd), out);
        for (const e of out) if (e.e === 'hit' && (e.side === 0)) sum += e.hp * 1.6 ** (Math.floor(e.cell / COLS) - 2);
      }
      all[key]![shape] = sum / seeds;
    }
  }
  return (table = all);
}
/** Three rows of one shape hanging in the middle of the sky. */
export function field(shape: Shape, n: number): Game {
  let rows: Row[] = [];
  for (let seed = n * 50; !rows.length; seed++) {
    const c = makeWave(seed).coming;
    if (c[2]!.find(Boolean)!.shape === shape) rows = c.slice(2, 5);
    else if (c[5]!.find(Boolean)!.shape === shape) rows = c.slice(5, 8);
  }
  const g = newGame(n);
  g.grid = g.grid.map((_, c) => {
    const t = rows[2 - (Math.floor(c / COLS) - 1)]?.[c % COLS];
    return t ? { ...t, id: c, got: {} } : null;
  });
  return g;
}

/** Every way to hang one card with what is there; the order inside a pair does not matter. */
export function* ways(g: Game): Generator<{ luck: Luck; slots: Slots }> {
  for (const luck of offer(g)!) {
    const have = g.slots.filter((k): k is Luck => k !== null);
    const sets = have.length < 4 ? [[...have, luck]] : have.map((_, i) => have.map((k, j) => (i === j ? luck : k)));
    for (const set of sets) {
      const four: Slots = [...set, null, null, null].slice(0, 4);
      for (const [a, b, c, d] of [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]] as const) yield { luck, slots: [four[a]!, four[b]!, four[c]!, four[d]!] };
    }
  }
}

export function fit(g: Game, how: Pick): { luck: Luck; slots: Slots } {
  const t = how === 'colour' ? null : measure();
  // What will have to be worn down: what hangs there and the next three rows.
  const ahead = [...g.grid.filter(Boolean).map((a) => a!), ...g.coming.slice(0, 3).flat().filter(Boolean).map((a) => a!)];
  let best: { luck: Luck; slots: Slots } | null = null;
  let top = -Infinity;
  for (const w of ways(g)) {
    let s = 0;
    for (const side of [0, 1] as const) {
      const key = sideKey(w.slots, side);
      for (const a of ahead) s += a.hp * (t ? t[key]![a.shape] : 1) * (how !== 'shape' && key.includes(String(a.luck)) ? MATCH : 1);
    }
    if (how === 'anti') s = -s;
    if (s > top) { top = s; best = w; }
  }
  return best!;
}

export interface Result { won: boolean; throws: number; ticks: number[]; worst: number; game: Game }
export function run(seed: number, aim: Aim, how: Pick, salt = 0): Result {
  const g = newGame(seed);
  const rnd = seeded(mix(seed, 5000 + salt));
  const ticks: number[] = [];
  let worst = 0;
  while (g.phase !== 'won' && g.phase !== 'lost') {
    if (g.phase === 'offer') {
      const all = [...ways(g)];
      const w = how === 'random' ? all[rnd(all.length)]! : fit(g, how);
      if (!pick(g, w.luck, w.slots)) throw new Error('bad pick');
      continue;
    }
    throwBeans(g, aim === 'random' ? randomAim(rnd) : aim === 'plain' ? plainAim(g, rnd) : goodAim(g));
    let n = 0;
    while (g.phase === 'fly') { tick(g); n++; worst = Math.max(worst, g.flight ? (g.flight as { beans: unknown[] }).beans.length : 0); }
    ticks.push(n);
  }
  return { won: g.phase === 'won', throws: g.throws, ticks, worst, game: g };
}
