import { BOOST, EXTRA, ROUNDS, SIDE, SLOTS, TOOLS, WIND } from './specs';
import type { Active, El, Link, Reaction, Run, Thing, Tool } from './types';

const isEl = (k: Tool | El): k is El => k === 'fire' || k === 'water' || k === 'wind' || k === 'bolt';
const receive = (run: Run, gifts: readonly (Tool | El)[]): Run => ({
  ...run,
  things: [...run.things, ...gifts.map((k, i): Thing => ({ id: run.nextId + i, lv: 1, elv: 1, ...(isEl(k) ? { el: k } : { tool: k }) }))],
  nextId: run.nextId + gifts.length,
});
export function newRun(): Run {
  const run = receive({ round: 0, things: [], at: {}, nextId: 1, done: false }, ROUNDS[0]!.gifts);
  return { ...run, at: { 1: 4 } };
}
export function advance(run: Run): Run {
  const next = ROUNDS[run.round + 1];
  return next ? receive({ ...run, round: run.round + 1 }, next.gifts) : { ...run, done: true };
}

export const find = (run: Run, id: number): Thing | undefined => run.things.find((t) => t.id === id);
export const inSlot = (run: Run, slot: number): Thing | undefined => run.things.find((t) => run.at[t.id] === slot);
export const beside = (a: number, b: number): boolean =>
  Math.abs((a % SIDE) - (b % SIDE)) + Math.abs(Math.floor(a / SIDE) - Math.floor(b / SIDE)) === 1;
const NEAR: readonly (readonly number[])[] = Array.from({ length: SLOTS }, (_, a) => Array.from({ length: SLOTS }, (_, b) => b).filter((b) => beside(a, b)));

export interface Join {
  how: 'pour' | 'merge' | 'swap';
  thing: Thing;
  /** An element that had to make room and goes to the shelf. */
  back?: { el: El; elv: number };
}
/** What `a` dropped on `b` makes, or null if nothing. The result keeps the id and the place of `b`. */
export function join(a: Thing, b: Thing): Join | null {
  if (a.id === b.id) return null;
  if (!a.tool && !b.tool) return a.el === b.el && a.elv + b.elv === 2 ? { how: 'merge', thing: { ...b, elv: 2 } } : null;
  if (a.tool && b.tool) {
    if (a.tool !== b.tool || a.lv + b.lv !== 2) return null;
    const thing: Thing = { ...b, lv: 2 };
    if (!a.el) return { how: 'merge', thing };
    if (!b.el) return { how: 'merge', thing: { ...thing, el: a.el, elv: a.elv } };
    if (a.el === b.el && a.elv + b.elv === 2) return { how: 'merge', thing: { ...thing, elv: 2 } };
    return { how: 'merge', thing, back: { el: a.el, elv: a.elv } };
  }
  const [el, tool] = a.tool ? [b, a] : [a, b];
  const made: Thing = { ...tool, id: b.id, el: el.el!, elv: el.elv };
  if (!tool.el) return { how: 'pour', thing: made };
  if (tool.el === el.el) return tool.elv + el.elv === 2 ? { how: 'merge', thing: { ...made, elv: 2 } } : null;
  return { how: 'swap', thing: made, back: { el: tool.el, elv: tool.elv } };
}
const without = (at: Run['at'], id: number): Run['at'] => {
  const next = { ...at };
  delete next[id];
  return next;
};
export function combine(run: Run, a: number, b: number): Run | null {
  const [x, y] = [find(run, a), find(run, b)];
  const made = x && y && join(x, y);
  if (!made) return null;
  const things = run.things.filter((t) => t.id !== a).map((t) => (t.id === b ? made.thing : t));
  if (made.back) things.push({ id: run.nextId, lv: 1, ...made.back });
  return { ...run, things, at: without(run.at, a), nextId: run.nextId + (made.back ? 1 : 0) };
}
/** Lays a thing in a slot. Whatever lies there goes where the first came from. */
export function place(run: Run, id: number, slot: number): Run | null {
  if (!find(run, id) || slot < 0 || slot >= SLOTS) return null;
  const there = inSlot(run, slot);
  const from = run.at[id];
  let at = { ...run.at, [id]: slot };
  if (there && there.id !== id) at = from === undefined ? without(at, there.id) : { ...at, [there.id]: from };
  return { ...run, at };
}
export const shelve = (run: Run, id: number): Run => ({ ...run, at: without(run.at, id) });

/** Takes the element back out of a tool; it goes to the shelf. */
export function takeOut(run: Run, id: number): Run | null {
  const t = find(run, id);
  if (!t?.tool || !t.el) return null;
  const { el, elv, ...bare } = t;
  return { ...run, things: [...run.things.map((x) => (x === t ? { ...bare, elv: 1 } : x)), { id: run.nextId, lv: 1, el, elv }], nextId: run.nextId + 1 };
}
/** Splits a big tool (its element stays) or a big element in two; the second half goes to the shelf. */
export function split(run: Run, id: number): Run | null {
  const t = find(run, id);
  if (!t) return null;
  const half: Thing | null = t.tool && t.lv === 2 ? { id: run.nextId, tool: t.tool, lv: 1, elv: 1 } : !t.tool && t.elv === 2 ? { id: run.nextId, el: t.el!, lv: 1, elv: 1 } : null;
  if (!half) return null;
  return { ...run, things: [...run.things.map((x) => (x === t ? (t.tool ? { ...t, lv: 1 } : { ...t, elv: 1 }) : x)), half], nextId: run.nextId + 1 };
}

const REACT: Partial<Record<string, Reaction>> = { 'fire wind': 'blaze', 'wind fire': 'blaze', 'fire water': 'out', 'water fire': 'out', 'water bolt': 'spark', 'bolt water': 'spark', 'wind water': 'ice', 'water wind': 'ice' };
/** Reactions between neighbours, each pair once. */
export function links(run: Run): Link[] {
  const out: Link[] = [];
  for (const a of run.things)
    for (const b of run.things) {
      const [x, y] = [run.at[a.id], run.at[b.id]];
      const what = REACT[`${a.el} ${b.el}`];
      if (what && x !== undefined && y !== undefined && x < y && beside(x, y)) out.push({ a: a.id, b: b.id, what });
    }
  return out;
}

/** For measuring only: rules left out. */
export interface Without {
  /** No reaction that helps. */
  good?: boolean;
  /** Water does not put fire out. */
  bad?: boolean;
  /** Bells help nobody. */
  bells?: boolean;
}
/** Everything on the board, in reading order, with what the neighbours do to it. */
export function active(run: Run, ban: Without = {}): Active[] {
  const grid: (Thing | undefined)[] = [];
  for (const t of run.things) {
    const at = run.at[t.id];
    if (at !== undefined) grid[at] = t;
  }
  const out: Active[] = [];
  for (let slot = 0; slot < SLOTS; slot++) {
    const thing = grid[slot];
    if (!thing) continue;
    const { tool, el } = thing;
    let times = 1;
    let doused = false;
    let speed = 0;
    const bells: number[] = [];
    for (const n of NEAR[slot]!) {
      const other = grid[n];
      if (!other) continue;
      const good = (el === 'fire' && other.el === 'wind') || (el === 'water' && other.el === 'wind') || (el === 'bolt' && other.el === 'water');
      if (good && !ban.good) times += BOOST * other.elv;
      if (el === 'fire' && other.el === 'water' && !ban.bad) doused = true;
      if (other.tool === 'bell' && tool && tool !== 'kite' && tool !== 'bell' && !ban.bells) {
        speed += helpOf(other);
        bells.push(other.id);
      }
    }
    const spec = tool && TOOLS[tool];
    const windy = el === 'wind' ? WIND[thing.elv - 1]! : 0;
    let n = spec ? spec.n[thing.lv - 1]! : 0;
    if (tool === 'kite') n = Math.round((n * (100 + windy)) / 100);
    if (tool === 'bell') n = helpOf(thing);
    out.push({
      thing, slot, n, bells, times: doused ? 0 : times, out: doused, ice: el === 'water' && times > 1,
      every: spec ? Math.ceil((spec.every * 100) / (100 + speed + windy)) : 0,
      extra: !tool || !el || el === 'wind' || doused ? 0 : EXTRA[el][tool][thing.elv - 1]! * times,
    });
  }
  return out;
}
const helpOf = (bell: Thing): number => Math.round((TOOLS.bell.n[bell.lv - 1]! * (100 + (bell.el === 'wind' ? WIND[bell.elv - 1]! : 0))) / 100);
