import { dice } from './draw';
import { fight } from './fight';
import { KINDS, MOST, SLOTS } from './specs';
import type { El, Foe, Kind, Run, Table, Thing, Tool } from './types';

/** How many single pieces are owned of each kind; a big one counts as two, the biggest as four. */
export type Stock = Record<Kind, number>;
const worth = (size: number): number => 2 ** (size - 1);
const TOOL_KINDS = KINDS.slice(0, 5) as Tool[];
const EL_KINDS = KINDS.slice(5) as El[];
export const nothing = (): Stock => Object.fromEntries(KINDS.map((k) => [k, 0])) as Stock;
export function stockOf(things: readonly Thing[]): Stock {
  const out = nothing();
  for (const t of things) {
    if (t.tool) out[t.tool] += worth(t.lv);
    if (t.el) out[t.el] += worth(t.elv);
  }
  return out;
}
export type Cell = Omit<Thing, 'id'>;
/** What lies on the nine dishes, whatever it is called. */
export type Plan = (Cell | null)[];
export const layOut = (plan: Plan, foe: Foe): Run => {
  const run: Run = { things: [], at: {}, nextId: SLOTS + 1, foe };
  plan.forEach((c, slot) => {
    if (!c) return;
    run.things.push({ id: slot + 1, ...c });
    run.at[slot + 1] = slot;
  });
  return run;
};
export const planOf = (table: Table): Plan => Array.from({ length: SLOTS }, (_, slot) => {
  const t = table.things.find((x) => table.at[x.id] === slot);
  if (!t) return null;
  const { id: _id, ...cell } = t;
  return cell;
});
type Roll = (n: number) => number;
const spare = (plan: Plan, stock: Stock): Stock => {
  const left = { ...stock };
  for (const c of plan) {
    if (c?.tool) left[c.tool] -= worth(c.lv);
    if (c?.el) left[c.el] -= worth(c.elv);
  }
  return left;
};
const pick = <T>(roll: Roll, l: readonly T[]): T | undefined => (l.length ? l[roll(l.length)] : undefined);
/** The biggest size that so many pieces make. */
const size = (n: number): number => Math.min(MOST, Math.floor(Math.log2(n)) + 1);

/** One small change to a table, out of what is owned; null if it cannot be made. */
function alter(plan: Plan, stock: Stock, roll: Roll): Plan | null {
  const next = [...plan];
  const a = roll(SLOTS);
  const here = plan[a];
  const k = roll(10);
  if (k < 3) {
    const b = roll(SLOTS);
    [next[a], next[b]] = [plan[b]!, here!];
    return next;
  }
  if (k < 4 && here) {
    const b = roll(SLOTS);
    const there = plan[b];
    if (a === b || !there?.tool || !here.tool) return null;
    // The elements of two tools change places.
    const put = (c: Cell, from: Cell): Cell => (from.el ? { tool: c.tool!, lv: c.lv, el: from.el, elv: from.elv } : { tool: c.tool!, lv: c.lv, elv: 1 });
    next[a] = put(here, there);
    next[b] = put(there, here);
    return next;
  }
  // The rest of the changes lay something down that is free, or that is taken from elsewhere.
  if (k < 7) {
    next[a] = null;
    let left = spare(next, stock);
    const tool = pick(roll, roll(5) ? TOOL_KINDS.filter((x) => stock[x]) : []);
    if (!tool) {
      const el = pick(roll, EL_KINDS.filter((x) => left[x] > 0));
      if (el) next[a] = { el, lv: 1, elv: 1 + roll(size(left[el])) };
      return next;
    }
    if (left[tool] <= 0) {
      const from = pick(roll, next.flatMap((c, i) => (c?.tool === tool ? [i] : [])))!;
      next[from] = next[from]!.el && roll(2) ? { el: next[from]!.el!, lv: 1, elv: next[from]!.elv } : null;
      left = spare(next, stock);
    }
    const lv = roll(3) ? size(left[tool]) : 1 + roll(size(left[tool]));
    const el = pick(roll, EL_KINDS.filter((x) => left[x] > 0));
    next[a] = el && roll(6) ? { tool, lv, el, elv: roll(3) ? size(left[el]) : 1 } : { tool, lv, elv: 1 };
    return next;
  }
  if (!here) return null;
  if (k < 8) {
    // Another size of the tool.
    if (!here.tool) return null;
    next[a] = { ...here, lv: 1 + roll(size(spare(plan, stock)[here.tool] + worth(here.lv))) };
    return next;
  }
  next[a] = here.tool ? { tool: here.tool, lv: here.lv, elv: 1 } : null;
  const left = spare(next, stock);
  const el = pick(roll, EL_KINDS.filter((x) => left[x] > 0));
  if (!el) return next;
  next[a] = { ...(here.tool ? { tool: here.tool } : {}), lv: here.lv, el, elv: 1 + roll(size(left[el])) };
  return next;
}
/** A table somebody might lay without a plan: whatever comes to hand, tools rather than bare elements, no thought for neighbours. */
export function scatter(stock: Stock, roll: Roll): Plan {
  const plan: Plan = Array.from({ length: SLOTS }, () => null);
  const left = { ...stock };
  const order = plan.map((_, i) => i);
  for (let i = SLOTS - 1; i > 0; i--) {
    const j = roll(i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  for (const slot of order) {
    const tool = roll(8) ? pick(roll, TOOL_KINDS.filter((k) => left[k] > 0)) : undefined;
    const el = tool && !roll(3) ? undefined : pick(roll, EL_KINDS.filter((k) => left[k] > 0));
    if (!tool && !el) continue;
    const cell: Cell = { lv: tool ? 1 + roll(size(left[tool])) : 1, elv: el ? 1 + roll(size(left[el])) : 1, ...(tool ? { tool } : {}), ...(el ? { el } : {}) };
    if (tool) left[tool] -= worth(cell.lv);
    if (el) left[el] -= worth(cell.elv);
    plan[slot] = cell;
  }
  return plan;
}

/** Looks for a table that wins with even luck, a stretch at a time, so that a page can look while it goes on living. */
export class Search {
  plan: Plan;
  /** Above 0 for a win; below, the share of the crowd's health that was left. */
  score: number;
  tries = 0;
  best: Plan;
  private top: number;
  private heat = 0.05;
  private readonly roll: Roll;
  /** `more`: how much healthier the crowd is than its own, for finding a table with something to spare. */
  constructor(readonly stock: Stock, readonly foe: Foe, seed: number, start?: Plan, public more = 1) {
    this.roll = dice(seed);
    this.plan = start && Object.values(spare(start, stock)).every((n) => n >= 0) ? start : scatter(stock, this.roll);
    this.best = this.plan;
    this.score = this.top = this.rate(this.plan);
  }
  private rate(plan: Plan): number {
    const r = fight(layOut(plan, this.foe), { more: this.more });
    return r.won ? 1 : -r.part + r.time / 2000;
  }
  get won(): boolean {
    return this.top === 1;
  }
  /** How near the best table came: below 0, the share of the crowd's health that was left. */
  get part(): number {
    return this.top;
  }
  get table(): Run {
    return layOut(this.best, this.foe);
  }
  /** Makes the crowd healthier and goes on from the best table. */
  raise(by: number): void {
    this.more *= by;
    this.plan = this.best;
    this.score = this.top = this.rate(this.best);
    this.heat = 0.05;
  }
  step(n: number): boolean {
    for (let i = 0; i < n && !this.won; i++) {
      this.tries++;
      let next: Plan = this.plan;
      for (let k = 1 + this.roll(3); k > 0; k--) next = alter(next, this.stock, this.roll) ?? next;
      const s = this.rate(next);
      this.heat = Math.max(0.004, this.heat * 0.998);
      if (s >= this.score || this.roll(1000) / 1000 < Math.exp((s - this.score) / this.heat)) {
        this.plan = next;
        this.score = s;
        if (s > this.top) {
          this.top = s;
          this.best = next;
        }
      }
      // Stuck: once more from the best, or from somewhere else.
      if (this.tries % 1200 === 0 && !this.won) {
        this.plan = this.tries % 2400 ? this.best : scatter(this.stock, this.roll);
        this.score = this.rate(this.plan);
        this.heat = 0.05;
      }
    }
    return this.won;
  }
}
