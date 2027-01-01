import { combine, fight, join, links, place, receive, shelve, SLOTS, split, takeOut, find, YEARS, type Keeper, type Result, type Run, type Without } from '../core';

/** Repeatable dice; only the measuring programs use them. */
export function dice(seed: number): (n: number) => number {
  let s = seed >>> 0;
  return (n) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) % n;
  };
}
type Dice = ReturnType<typeof dice>;

/** What is owned in a night after the gifts taken so far, all of it apart and on the shelf. */
export function owned(year: number, picks: readonly number[], keeper?: Keeper): Run {
  const { nights } = YEARS[year]!;
  let run: Run = { things: [], at: {}, nextId: 1, foe: nights[picks.length - 1]!.foe, ...(keeper ? { keeper } : {}) };
  picks.forEach((p, i) => (run = receive(run, nights[i]!.offers[p]!.gifts)));
  return run;
}
/** Every way to choose up to and including a night. */
export function choices(year: number, night: number): number[][] {
  let out: number[][] = [[]];
  for (let i = 0; i <= night; i++) out = out.flatMap((p) => YEARS[year]!.nights[i]!.offers.map((_, k) => [...p, k]));
  return out;
}
const pick = <T>(d: Dice, l: readonly T[]): T => l[d(l.length)]!;
/** Joins of the kinds wanted that are possible now. */
function joins(run: Run, tools: boolean): [number, number][] {
  const out: [number, number][] = [];
  for (const a of run.things) for (const b of run.things) {
    const j = a.id < b.id || (!a.tool && b.tool) ? join(a, b) : null;
    if (j && !j.back && (tools || !(a.tool && b.tool))) out.push([a.id, b.id]);
  }
  return out;
}
const fill = (d: Dice, run: Run): Run => {
  let left = [...run.things];
  // A real player does not leave a tool on the shelf for a bare element, but may well place some elements bare.
  for (let slot = 0; slot < SLOTS && left.length; slot++) {
    const tools = left.filter((t) => t.tool);
    const t = tools.length && d(4) ? pick(d, tools) : pick(d, left);
    left = left.filter((x) => x !== t);
    run = place(run, t.id, slot)!;
  }
  // Shuffle the slots.
  const slots = Array.from({ length: SLOTS }, (_, i) => i);
  for (let i = SLOTS - 1; i > 0; i--) {
    const j = d(i + 1);
    [slots[i], slots[j]] = [slots[j]!, slots[i]!];
  }
  return { ...run, at: Object.fromEntries(Object.entries(run.at).map(([id, s]) => [id, slots[s]!])) };
};
/** A board somebody might make without a plan: some things joined, as much laid out as fits. */
export function randomBoard(all: Run, d: Dice): Run {
  let run = all;
  const most = joins(run, true).length;
  for (let k = d(Math.min(most, 9) + 1); k > 0; k--) {
    const l = joins(run, true);
    if (!l.length) break;
    run = combine(run, ...pick(d, l))!;
  }
  return fill(d, run);
}
/** "Merge everything, put every element into something, fill the board", laid out without a thought for neighbours. */
export function mergedBoard(all: Run, d: Dice): Run {
  let run = all;
  // Same with same first, then elements into tools.
  for (const same of [true, false])
    for (;;) {
      const l = joins(run, true).filter(([a, b]) => {
        const [x, y] = [find(run, a)!, find(run, b)!];
        return same ? !!x.tool === !!y.tool : !x.tool && !!y.tool && !y.el;
      });
      if (!l.length) break;
      run = combine(run, ...pick(d, l))!;
    }
  return fill(d, run);
}

/** Above 0 for a win; below, the share of its health the 액 kept. */
export const score = (r: Result, run: Run): number => (r.won ? 1 : -(r.hp + ((r.fog + r.shell) * run.foe.hp) / 30) / (run.foe.hp * 1.5));
export function change(run: Run, d: Dice): Run | null {
  const a = pick(d, run.things).id;
  const k = d(20);
  if (k < 9) return place(run, a, d(SLOTS));
  if (k < 10) return shelve(run, a);
  if (k < 16) return combine(run, a, pick(d, run.things).id);
  if (k < 18) return takeOut(run, a);
  return split(run, a);
}
/** Improves a random board by small changes until it wins or the tries run out. */
export function climb(all: Run, d: Dice, tries: number, ban: Without = {}, seen?: () => void, blind = false): { run: Run; score: number } {
  let run = randomBoard(all, d);
  let best = score(fight(run, false, ban), run);
  let heat = 0.06;
  seen?.();
  for (let i = 0; i < tries && best <= 0; i++) {
    let next: Run | null = run;
    for (let k = blind ? 1 : 1 + d(3); k > 0 && next; k--) next = change(next, d);
    if (!next || !Object.keys(next.at).length) continue;
    const s = score(fight(next, false, ban), next);
    seen?.();
    heat *= 0.9995;
    if (s >= best || (!blind && d(1000) / 1000 < Math.exp((s - best) / heat))) [run, best] = [next, s];
  }
  return { run, score: best };
}

/** Which element is in which tool, and which reactions there are: what a person would call "the same idea". */
export const pairs = (run: Run): string => run.things.filter((t) => run.at[t.id] !== undefined && t.tool).map((t) => `${t.lv > 1 ? 'big ' : ''}${t.el ? `${t.elv > 1 ? 'big ' : ''}${t.el} ` : ''}${t.tool}`).sort().join(', ');
export const reactions = (run: Run): string => {
  const n: Record<string, number> = {};
  for (const l of links(run)) n[l.what] = (n[l.what] ?? 0) + 1;
  return Object.entries(n).sort().map(([k, v]) => `${k}×${v}`).join(' ') || 'none';
};
/** The element in the hardest-working tools, whatever their size: a coarser idea of "the same". */
export const idea = (run: Run): string => [...new Set(run.things.filter((t) => run.at[t.id] !== undefined && t.tool && t.el).map((t) => `${t.el}-${t.tool}`))].sort().join(' ');

/** The most harm a set of things can be made to do in one night (health without end), and the table that does it. */
export function hardest(all: Run, d: Dice, times = 6, steps = 4000, worth: (run: Run, r: Result) => number = (_, r) => HUGE - r.hp, hp = HUGE): { run: Run; harm: number } {
  const wild = { ...all, foe: { ...all.foe, hp } };
  let top = { run: wild, harm: -1 };
  for (let k = 0; k < times; k++) {
    let run = randomBoard(wild, d);
    let s = worth(run, fight(run, false));
    let heat = 0.15;
    for (let i = 0; i < steps; i++, heat *= 0.9993) {
      let next: Run | null = run;
      for (let j = 1 + d(3); j > 0 && next; j--) next = change(next, d) ?? next;
      const v = worth(next!, fight(next!, false));
      // Compared by ratio, because harm grows by multiples.
      if (v >= s || d(1000) / 1000 < Math.exp((Math.log(v + 5) - Math.log(s + 5)) / heat)) [run, s] = [next!, v];
      if (s > top.harm) top = { run, harm: s };
    }
  }
  return top;
}
export const HUGE = 1e7;
