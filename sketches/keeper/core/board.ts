import { lenders, near, packs } from './keepers';
import { BOOST, EXTRA, MOST, SLOTS, TOOLS, WIND } from './specs';
import type { Active, El, Link, Reaction, Run, Table, Thing } from './types';

export const find = (run: Table, id: number): Thing | undefined => run.things.find((t) => t.id === id);
export const inSlot = (run: Table, slot: number): Thing | undefined => run.things.find((t) => run.at[t.id] === slot);

const same = (x: number, y: number): boolean => x === y && x < MOST;
export interface Join {
  how: 'pour' | 'merge' | 'swap';
  thing: Thing;
  /** An element that had to make room and goes to the shelf. */
  back?: { el: El; elv: number };
}
/** What `a` dropped on `b` makes, or null if nothing. The result keeps the id and the place of `b`. */
export function join(a: Thing, b: Thing): Join | null {
  if (a.id === b.id) return null;
  if (!a.tool && !b.tool) return a.el === b.el && same(a.elv, b.elv) ? { how: 'merge', thing: { ...b, elv: b.elv + 1 } } : null;
  if (a.tool && b.tool) {
    if (a.tool !== b.tool || !same(a.lv, b.lv)) return null;
    const thing: Thing = { ...b, lv: b.lv + 1 };
    if (!a.el) return { how: 'merge', thing };
    if (!b.el) return { how: 'merge', thing: { ...thing, el: a.el, elv: a.elv } };
    if (a.el === b.el && same(a.elv, b.elv)) return { how: 'merge', thing: { ...thing, elv: b.elv + 1 } };
    return { how: 'merge', thing, back: { el: a.el, elv: a.elv } };
  }
  const [el, tool] = a.tool ? [b, a] : [a, b];
  const made: Thing = { ...tool, id: b.id, el: el.el!, elv: el.elv };
  if (!tool.el) return { how: 'pour', thing: made };
  if (tool.el === el.el) return same(tool.elv, el.elv) ? { how: 'merge', thing: { ...made, elv: el.elv + 1 } } : null;
  return { how: 'swap', thing: made, back: { el: tool.el, elv: tool.elv } };
}
const without = (at: Table['at'], id: number): Table['at'] => {
  const next = { ...at };
  delete next[id];
  return next;
};
export function combine<T extends Table>(run: T, a: number, b: number): T | null {
  const [x, y] = [find(run, a), find(run, b)];
  const made = x && y && join(x, y);
  if (!made) return null;
  const things = run.things.filter((t) => t.id !== a).map((t) => (t.id === b ? made.thing : t));
  if (made.back) things.push({ id: run.nextId, lv: 1, ...made.back });
  return { ...run, things, at: without(run.at, a), nextId: run.nextId + (made.back ? 1 : 0) };
}
/** Lays a thing in a slot. Whatever lies there goes where the first came from. */
export function place<T extends Table>(run: T, id: number, slot: number): T | null {
  if (!find(run, id) || slot < 0 || slot >= SLOTS) return null;
  const there = inSlot(run, slot);
  const from = run.at[id];
  let at = { ...run.at, [id]: slot };
  if (there && there.id !== id) at = from === undefined ? without(at, there.id) : { ...at, [there.id]: from };
  return { ...run, at };
}
export const shelve = <T extends Table>(run: T, id: number): T => ({ ...run, at: without(run.at, id) });

/** Takes the element back out of a tool; it goes to the shelf. */
export function takeOut<T extends Table>(run: T, id: number): T | null {
  const t = find(run, id);
  if (!t?.tool || !t.el) return null;
  const { el, elv, ...bare } = t;
  return { ...run, things: [...run.things.map((x) => (x === t ? { ...bare, elv: 1 } : x)), { id: run.nextId, lv: 1, el, elv }], nextId: run.nextId + 1 };
}
/** Splits a big tool (its element stays) or a big element into two of the size below; the second half goes to the shelf. */
export function split<T extends Table>(run: T, id: number): T | null {
  const t = find(run, id);
  if (!t) return null;
  const half: Thing | null = t.tool && t.lv > 1 ? { id: run.nextId, tool: t.tool, lv: t.lv - 1, elv: 1 } : !t.tool && t.elv > 1 ? { id: run.nextId, el: t.el!, lv: 1, elv: t.elv - 1 } : null;
  if (!half) return null;
  return { ...run, things: [...run.things.map((x) => (x === t ? (t.tool ? { ...t, lv: t.lv - 1 } : { ...t, elv: t.elv - 1 }) : x)), half], nextId: run.nextId + 1 };
}

/** What an element gets from a neighbour. */
const GETS: Partial<Record<string, Reaction>> = { 'fire wind': 'blaze', 'fire water': 'out', 'bolt water': 'spark', 'water wind': 'ice' };
/** A table with the keeper who decides its neighbours. */
export type Kept = Table & Pick<Run, 'keeper'>;
/** Reactions between neighbours, each pair once. */
export function links(run: Kept): Link[] {
  const out: Link[] = [];
  for (const a of run.things)
    for (const b of run.things) {
      const [x, y] = [run.at[a.id], run.at[b.id]];
      if (x === undefined || y === undefined || x >= y || !near(run.keeper, x).includes(y)) continue;
      const what = GETS[`${a.el} ${b.el}`] ?? GETS[`${b.el} ${a.el}`];
      if (what) out.push({ a: a.id, b: b.id, what });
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
export function active(run: Kept, ban: Without = {}): Active[] {
  const { keeper } = run;
  const grid: (Thing | undefined)[] = [];
  for (const t of run.things) {
    const at = run.at[t.id];
    if (at !== undefined) grid[at] = t;
  }
  /** What the neighbours make of the element that lies on a dish itself. */
  const fed = Array.from({ length: SLOTS }, (_, slot) => {
    const { el } = grid[slot] ?? {};
    let times = 1;
    let out = false;
    if (el) for (const n of near(keeper, slot)) {
      const other = grid[n];
      const what = other?.el && GETS[`${el} ${other.el}`];
      if (!what) continue;
      if (what === 'out') out ||= !ban.bad;
      else if (!ban.good) times += BOOST[other.elv - 1]!;
    }
    return { times, out };
  });
  // Where elements are shared, an empty tool wears the biggest one that reaches it.
  const worn = grid.map((thing, slot) => {
    let from = slot;
    if (thing?.tool && !thing.el) for (const n of lenders(keeper, slot)) {
      const [x, y] = [grid[n], grid[from]];
      if (x?.el && (!y?.el || x.elv > y.elv || (x.elv === y.elv && y.el === 'wind' && x.el !== 'wind'))) from = n;
    }
    const lender = grid[from];
    if (!thing) return undefined;
    // In a pack, tools that could be joined both grow by only lying side by side.
    const mates = packs(keeper) && thing.tool ? near(keeper, slot).flatMap((n) => grid[n] ?? []).filter((x) => x.tool === thing.tool && same(x.lv, thing.lv)).map((x) => x.id) : [];
    const grown = mates.length ? { ...thing, lv: thing.lv + 1 } : thing;
    return { from, mates, thing: from === slot ? grown : { ...grown, el: lender!.el!, elv: lender!.elv } };
  });
  const out: Active[] = [];
  for (let slot = 0; slot < SLOTS; slot++) {
    const here = worn[slot];
    if (!here) continue;
    const { thing, from, mates } = here;
    const { tool, el } = thing;
    const { times, out: doused } = fed[from]!;
    let speed = 0;
    const bells: number[] = [];
    if (tool && tool !== 'kite' && tool !== 'bell' && !ban.bells) for (const n of near(keeper, slot)) {
      const other = worn[n]?.thing;
      if (other?.tool !== 'bell') continue;
      speed += helpOf(other);
      bells.push(other.id);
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
      ...(from === slot ? {} : { from: grid[from]!.id }),
      ...(mates.length ? { mates } : {}),
    });
  }
  return out;
}
const helpOf = (bell: Thing): number => Math.round((TOOLS.bell.n[bell.lv - 1]! * (100 + (bell.el === 'wind' ? WIND[bell.elv - 1]! : 0))) / 100);
