import { FUSE_FROM, RECIPES, ROUNDS, SIZE, SPECS } from './specs';
import type { Item, Kind, Run } from './types';

export const isOpen = (round: number, x: number, y: number): boolean => ROUNDS[round]!.cells[y]?.[x] === '#';

/** The cells an item covers from a corner, or null where it does not fit the open part of the pouch. */
export function cover(round: number, kind: Kind, at: number): number[] | null {
  const x0 = at % SIZE;
  const y0 = Math.floor(at / SIZE);
  const out: number[] = [];
  for (const [dx, dy] of SPECS[kind].shape) {
    if (x0 + dx >= SIZE || !isOpen(round, x0 + dx, y0 + dy)) return null;
    out.push((y0 + dy) * SIZE + x0 + dx);
  }
  return out;
}

/** Cell → id of the item on it. */
export function board(run: Run): (number | undefined)[] {
  const out = new Array<number | undefined>(SIZE * SIZE).fill(undefined);
  for (const item of run.items) {
    const at = run.at[item.id];
    if (at !== undefined) for (const c of cover(run.round, item.kind, at) ?? []) out[c] = item.id;
  }
  return out;
}
export const find = (run: Run, id: number): Item | undefined => run.items.find((i) => i.id === id);

function arrive(run: Run): Run {
  const items = [...run.items];
  let nextId = run.nextId;
  for (const kind of ROUNDS[run.round]!.gifts) items.push({ id: nextId++, kind, lv: 1 });
  return { ...run, items, nextId };
}
/** The first two beans are already in the pouch, side by side, waiting to be put together. */
export const newRun = (): Run => ({ ...arrive({ round: 0, items: [], at: {}, nextId: 1, done: false }), at: { 1: 5, 2: 6 } });

/** After a win: the next foe, the next gifts, the same pouch. */
export function advance(run: Run): Run {
  if (run.round + 1 >= ROUNDS.length) return { ...run, done: true };
  return arrive({ ...run, round: run.round + 1 });
}

/** Puts an item into the pouch. Whatever was in the way goes to the shelf. Null where it cannot lie. */
export function place(run: Run, id: number, at: number): { run: Run; moved: number[] } | null {
  const item = find(run, id);
  const cells = item && cover(run.round, item.kind, at);
  if (!cells) return null;
  const now = board(run);
  const moved = [...new Set(cells.map((c) => now[c]).filter((i) => i !== undefined && i !== id))] as number[];
  const next = { ...run.at, [id]: at };
  for (const m of moved) delete next[m];
  return { run: { ...run, at: next }, moved };
}
export function shelve(run: Run, id: number): Run {
  const at = { ...run.at };
  delete at[id];
  return { ...run, at };
}

/** What two items become together, if anything: the same twice is stronger, some pairs are something new. */
export function together(run: Run, a: Item, b: Item): { kind: Kind; lv: number; merge: boolean } | null {
  if (a.id === b.id) return null;
  if (a.kind === b.kind) return a.lv === b.lv && a.lv < 3 ? { kind: a.kind, lv: a.lv + 1, merge: true } : null;
  if (run.round < FUSE_FROM) return null;
  const r = RECIPES.find(([p, q]) => (p === a.kind && q === b.kind) || (q === a.kind && p === b.kind));
  return r ? { kind: r[2], lv: Math.max(a.lv, b.lv), merge: false } : null;
}

/** Finds a free place for a new item: on the ground its parts lay on if possible, else the nearest one. Pushes nothing away. */
function settle(run: Run, item: Item, ground: number[], first: number | undefined): Run {
  if (first === undefined) return run;
  const taken = board(run);
  let best = -1;
  let score = -Infinity;
  for (let at = 0; at < SIZE * SIZE; at++) {
    const cells = cover(run.round, item.kind, at);
    if (!cells || cells.some((c) => taken[c] !== undefined)) continue;
    const s = cells.filter((c) => ground.includes(c)).length * 10 - Math.hypot((at % SIZE) - (first % SIZE), Math.floor(at / SIZE) - Math.floor(first / SIZE));
    if (s > score) [best, score] = [at, s];
  }
  return best < 0 ? run : { ...run, at: { ...run.at, [item.id]: best } };
}

/** Drops `held` on `target`. The result lies where the target lay (or `held`, if the target was on the shelf), or on the shelf if there is no room. */
export function combine(run: Run, held: number, target: number): Run | null {
  const a = find(run, held);
  const b = find(run, target);
  const to = a && b && together(run, a, b);
  if (!to) return null;
  const item: Item = { id: run.nextId, kind: to.kind, lv: to.lv, parts: [b, a] };
  const now = board(run);
  const ground = now.flatMap((id, c) => (id === held || id === target ? [c] : []));
  const first = run.at[target] ?? run.at[held];
  const at = { ...run.at };
  delete at[held];
  delete at[target];
  const items = run.items.filter((i) => i.id !== held);
  items[items.findIndex((i) => i.id === target)] = item;
  return settle({ ...run, items, at, nextId: run.nextId + 1 }, item, ground, first);
}

/** Takes a merged or fused item apart again. Free, and always possible. */
export function split(run: Run, id: number): Run | null {
  const item = find(run, id);
  if (!item?.parts) return null;
  const ground = board(run).flatMap((i, c) => (i === id ? [c] : []));
  const first = run.at[id];
  const at = { ...run.at };
  delete at[id];
  let next: Run = { ...run, at, items: run.items.flatMap((i) => (i.id === id ? item.parts! : [i])) };
  for (const part of item.parts) next = settle(next, part, ground, first);
  return next;
}
