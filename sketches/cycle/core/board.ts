import { BOOST, CRIT, EVO_LIST, EVOS, EXTRA, MOST, SIDE, SLOTS, TOOLS, WIND } from './specs';
import type { Active, El, Foe, Link, Reaction, Table, Thing } from './types';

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

const ALL = Array.from({ length: SLOTS }, (_, i) => i);
/** With the shaggy dog on guard, everything around a dish is beside it, corners too. */
const linked = (a: number, b: number): boolean => a !== b && Math.abs((a % SIDE) - (b % SIDE)) <= 1 && Math.abs(Math.floor(a / SIDE) - Math.floor(b / SIDE)) <= 1;
const NEAR = ALL.map((a) => ALL.filter((b) => linked(a, b)));
export const near = (slot: number): readonly number[] => NEAR[slot]!;
/** Every pair of linked dishes, the lower number first. */
export const PATHS: readonly (readonly [number, number])[] = ALL.flatMap((a) => NEAR[a]!.filter((b) => a < b).map((b): [number, number] => [a, b]));

/** What the first element gets from the second beside it. */
const gets = (a: El, b: El): Reaction | undefined => (a === 'fire' ? (b === 'wind' ? 'blaze' : b === 'water' ? 'out' : undefined) : a === 'bolt' ? (b === 'water' ? 'spark' : undefined) : a === 'water' && b === 'wind' ? 'ice' : undefined);
/** Reactions between neighbours, each pair once. */
export function links(run: Table): Link[] {
  const out: Link[] = [];
  for (const a of run.things)
    for (const b of run.things) {
      const [x, y] = [run.at[a.id], run.at[b.id]];
      if (x === undefined || y === undefined || x >= y || !linked(x, y) || !a.el || !b.el) continue;
      const what = gets(a.el, b.el) ?? gets(b.el, a.el);
      if (what) out.push({ a: a.id, b: b.id, what });
    }
  return out;
}

const helpOf = (bell: Thing): number => Math.round((TOOLS.bell.n[bell.lv - 1]! * (100 + (bell.el === 'wind' ? WIND[bell.elv - 1]! : 0))) / 100);
/** Everything on the board, in reading order, with what the neighbours do to it, and the wind of the year. `bells`: false leaves the bells out, for measuring. */
export function active(run: Table & { foe?: Foe }, bells = true): Active[] {
  const grid: (Thing | undefined)[] = new Array(SLOTS).fill(undefined);
  for (const t of run.things) {
    const at = run.at[t.id];
    if (at !== undefined) grid[at] = t;
  }
  // Equal tools side by side both grow by only lying there.
  const mates = grid.map((own, slot) => (own?.tool && own.lv < MOST ? NEAR[slot]!.flatMap((n) => (grid[n]?.tool === own.tool && grid[n]!.lv === own.lv ? [grid[n]!.id] : [])) : []));
  const grown = grid.map((own, slot) => (own && mates[slot]!.length ? { ...own, lv: own.lv + 1 } : own));
  const gust = run.foe?.gust ?? 0;
  const out: Active[] = [];
  for (let slot = 0; slot < SLOTS; slot++) {
    const thing = grown[slot];
    if (!thing) continue;
    const { tool, el } = thing;
    let times = 1;
    let doused = false;
    let speed = 0;
    const rung: number[] = [];
    for (const n of NEAR[slot]!) {
      const other = grown[n];
      if (!other) continue;
      const what = el && other.el && gets(el, other.el);
      if (what === 'out') doused = true;
      else if (what) times += BOOST[other.elv - 1]! + (other.el === 'wind' ? gust : 0);
      if (bells && other.tool === 'bell' && tool && tool !== 'kite' && tool !== 'bell') {
        rung.push(other.id);
        speed += helpOf(other);
      }
    }
    const spec = tool && TOOLS[tool];
    const windy = el === 'wind' ? WIND[thing.elv - 1]! : 0;
    let n = spec ? spec.n[thing.lv - 1]! : 0;
    if (tool === 'kite') n = Math.round((n * (100 + windy)) / 100);
    if (tool === 'bell') n = helpOf(thing);
    const evo = tool && el && !doused && thing.lv > 1 ? EVO_LIST.find((e) => EVOS[e].tool === tool && EVOS[e].holds.includes(el) && NEAR[slot]!.some((s) => grid[s]?.tool === EVOS[e].beside || grid[s]?.el === EVOS[e].beside)) : undefined;
    out.push({
      thing, slot, n, bells: rung, times: doused ? 0 : times, out: doused, ice: el === 'water' && times > 1,
      every: spec ? Math.ceil((spec.every * 100) / (100 + speed + windy)) : 0,
      extra: !tool || !el || el === 'wind' || doused ? 0 : EXTRA[el][tool][thing.elv - 1]! * times,
      crit: !tool || (!spec!.hits && el !== 'bolt') ? 0 : CRIT.base + (el === 'bolt' ? CRIT.bolt[thing.elv - 1]! : 0),
      ...(mates[slot]!.length ? { mates: mates[slot]! } : {}),
      ...(evo ? { evo } : {}),
    });
  }
  return out;
}
