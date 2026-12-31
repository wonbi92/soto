/** Tools for trying pouches by program. Dice live here, never in the core. */
import { combine, cover, fight, FUSE_FROM, place, ROUNDS, shelve, SIZE, split, SPECS, together, type Run } from '../core';

export type Dice = () => number;
export function dice(seed: number): Dice {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let z = Math.imul(s ^ (s >>> 15), 1 | s);
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T>(list: readonly T[], d: Dice): T => list[Math.floor(d() * list.length)]!;

/** Everything owned by a round, unmerged, with an empty pouch. */
export function owned(round: number): Run {
  let id = 1;
  const items = ROUNDS.slice(0, round + 1).flatMap((r) => r.gifts.map((kind) => ({ id: id++, kind, lv: 1 })));
  return { round, items, at: {}, nextId: id, done: false };
}
function pairs(run: Run, fusing: boolean): [number, number][] {
  const out: [number, number][] = [];
  for (const a of run.items) for (const b of run.items) if (a.id < b.id) {
    const to = together(run, a, b);
    if (to && (fusing || to.merge)) out.push([a.id, b.id]);
  }
  return out;
}
export function mergeAll(run: Run): Run {
  for (;;) {
    const p = pairs(run, false)[0];
    if (!p) return run;
    run = combine(run, p[0], p[1])!;
  }
}
/** Puts shelf items into free places at random until nothing more fits. */
export function fill(run: Run, d: Dice): Run {
  const order = run.items.map((i) => i.id).sort(() => d() - 0.5);
  for (const id of order) {
    const free: Run[] = [];
    for (let at = 0; at < SIZE * SIZE; at++) {
      const p = place(run, id, at);
      if (p && !p.moved.length) free.push(p.run);
    }
    if (free.length) run = pick(free, d);
  }
  return run;
}
/** A legal pouch with no plan: some random merges and fusions, then a random fill. */
export function randomPouch(round: number, d: Dice): Run {
  let run = owned(round);
  for (let n = Math.floor(d() * run.items.length); n > 0; n--) {
    const all = pairs(run, true);
    if (!all.length) break;
    run = combine(run, ...pick(all, d))!;
  }
  return fill(run, d);
}

export interface Ban {
  fuse?: boolean;
  help?: boolean;
}
const allowed = (run: Run, ban: Ban): boolean =>
  run.items.every((i) => run.at[i.id] === undefined || ((!ban.fuse || SPECS[i.kind].lucks.length === 1) && (!ban.help || SPECS[i.kind].effect.type !== 'help')));

function change(run: Run, d: Dice): Run {
  const r = d();
  if (r < 0.6) {
    const id = pick(run.items, d).id;
    return place(run, id, Math.floor(d() * 16))?.run ?? run;
  }
  if (r < 0.64) return shelve(run, pick(run.items, d).id);
  if (r < 0.86) {
    const all = pairs(run, run.round >= FUSE_FROM);
    if (!all.length) return run;
    const [a, b] = pick(all, d);
    return d() < 0.5 ? combine(run, a, b)! : combine(run, b, a)!;
  }
  const made = run.items.filter((i) => i.parts);
  return made.length ? split(run, pick(made, d).id)! : run;
}
/** Below 0: how far from winning. Above 0: won, with that much to spare. */
export function score(run: Run): number {
  const { foe } = ROUNDS[run.round]!;
  const r = fight(run, false);
  return r.won ? 0.01 + r.lantern / 1000 : -r.hp / foe.hp - (r.lantern <= 0 ? 0.3 * (1 - r.time / 100) : 0);
}
/** Improves a pouch by small changes, now and then accepting a worse one, until it wins or runs out of steps. */
export function climb(round: number, d: Dice, steps: number, ban: Ban = {}, rate = score, cold = false): { run: Run; score: number } {
  let run = fill(owned(round), d);
  for (const i of run.items) if (!allowed(run, ban)) run = shelve(run, i.id);
  let now = rate(run);
  let best = { run, score: now };
  for (let i = 0; i < steps && best.score < 0; i++) {
    let next = change(run, d);
    while (d() < 0.35) next = change(next, d);
    if (next === run || !allowed(next, ban)) continue;
    const s = rate(next);
    const heat = cold ? 1e-9 : 0.06 * (1 - i / steps) + 0.004;
    if (s >= now || d() < Math.exp((s - now) / heat)) [run, now] = [next, s];
    if (now > best.score) best = { run, score: now };
  }
  return best;
}
/** What is in a pouch, wherever it lies. */
export const contents = (run: Run): string[] =>
  run.items.filter((i) => run.at[i.id] !== undefined && cover(run.round, i.kind, run.at[i.id]!)).map((i) => `${SPECS[i.kind].name}${i.lv > 1 ? i.lv : ''}`).sort();
export const kinds = (run: Run): string => [...new Set(contents(run).map((n) => n.replace(/\d/, '')))].sort().join(' ');
export const fusions = (run: Run): string =>
  run.items.filter((i) => run.at[i.id] !== undefined && SPECS[i.kind].lucks.length > 1).map((i) => SPECS[i.kind].name).sort().join(' ');
