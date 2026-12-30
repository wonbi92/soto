/**
 * Proposes levels: `npx tsx scripts/gen.ts <level> [seed] [seconds]` improves one random level step by step towards the targets below.
 * A fourth argument names a file with an earlier result of the same level and seed to go on from; a fifth picks another line of chance.
 * What was chosen is frozen in src/content/levels.ts; nothing is generated while playing.
 */
import { readFileSync } from 'node:fs';
import { neighbours, seeded, type LevelDef } from '../src/core';
import { anyOrder, board as made, casual, CASUAL, random, sender } from './bot';
import type { Join } from './fast';
import { average, chains, many } from './measure';

/** For comparing the rule with its variants; the game plays `chain`. */
const join = (process.env.JOIN ?? 'chain') as Join;
const board = (def: LevelDef) => made(def, join);

/** `o` is a tag, `#` a beam. Deep rooms rather than wide ones: colours stay buried behind several layers. */
const SMALL = ['..oooooo..', 'o.oooooo.o', 'oooooooooo', '.oooooooo.', '.oooooooo.', '.oooooooo.', '.oooooooo.', '.oooooooo.'];
const TWO = ['...oooo#oooo...', 'o.ooooo#ooooo.o', 'ooooooo#ooooooo', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.'];
const STOREYS = ['...ooooooooo...', 'o.ooooooooooo.o', 'ooooooooooooooo', '.ooooooooooooo.', '.#############.', '.ooooooooooooo.', '.ooooooooooooo.', '.ooooooooooooo.', '.ooooooooooooo.', '.ooooooooooooo.', '.ooooooooooooo.'];
const THREE = ['...ooooooooo...', 'o.ooooooooooo.o', 'ooooooooooooooo', '.ooooooooooooo.', '.#############.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.'];
const FOUR = ['...oooo#oooo...', 'o.ooooo#ooooo.o', 'ooooooo#ooooooo', '.oooooo#oooooo.', '.oooooo#oooooo.', '.#############.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.'];
const HALL = ['...oooo#oooo...', 'o.ooooo#ooooo.o', 'ooooooo#ooooooo', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.oooooo#oooooo.', '.#############.', '.ooooooooooooo.', '.ooooooooooooo.', '.ooooooooooooo.', '.ooooooooooooo.', '.ooooooooooooo.', '.ooooooooooooo.'];
const LAYERS = ['...ooooooooooo...', 'o.ooooooooooooo.o', 'ooooooooooooooooo', '.ooooooooooooooo.', '.###############.', '.ooooooo#ooooooo.', '.ooooooo#ooooooo.', '.ooooooo#ooooooo.', '.ooooooo#ooooooo.', '.###############.', '.ooooooooooooooo.', '.ooooooooooooooo.', '.ooooooooooooooo.', '.ooooooooooooooo.'];
const DEEP = ['...oooooo#oooooo...', 'o.ooooooo#ooooooo.o', 'ooooooooo#ooooooooo', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.#################.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.'];
const PILLARS = ['...ooooooooooooo...', 'o.ooooooooooooooo.o', 'ooooooooooooooooooo', '.ooooooooooooooooo.', '.#################.', '.ooooo#ooooo#ooooo.', '.ooooo#ooooo#ooooo.', '.ooooo#ooooo#ooooo.', '.ooooo#ooooo#ooooo.', '.ooooo#ooooo#ooooo.', '.ooooo#ooooo#ooooo.', '.ooooo#ooooo#ooooo.', '.ooooo#ooooo#ooooo.', '.ooooo#ooooo#ooooo.'];
const SIX = ['...oooooo#oooooo...', 'o.ooooooo#ooooooo.o', 'ooooooooo#ooooooooo', '.oooooooo#oooooooo.', '.#################.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.#################.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.', '.oooooooo#oooooooo.'];

interface Plan {
  mask: string[];
  kinds: number[];
  units: [number, number];
  /** Wanted wins of the middle casual bot, and of random play. */
  casual: number;
  random: [number, number];
  /** For the middle casual bot: the longest chain of a play, chains of three or more, pairs, the share of the house one tap clears, taps. */
  longest: number;
  threes: number;
  pairs: number;
  most: number;
  taps: number;
}
const EASY = { longest: 4.3, threes: 2.2, pairs: 3.3, most: 0.36, taps: 14.5 };
const REAL = { longest: 5.3, threes: 3.2, pairs: 4.4, most: 0.32, taps: 18.5 };
const HARD = { longest: 6.3, threes: 3.3, pairs: 5.5, most: 0.32, taps: 22.5 };
const PLANS: Record<number, Plan> = {
  3: { mask: SMALL, kinds: [0, 3, 1], units: [11, 16], casual: 1, random: [1, 1], longest: 3.4, threes: 1.2, pairs: 1.4, most: 0.5, taps: 7 },
  4: { mask: TWO, kinds: [2, 0, 1], units: [20, 34], casual: 0.92, random: [0.2, 0.65], ...EASY },
  5: { mask: STOREYS, kinds: [3, 2, 4], units: [20, 34], casual: 0.88, random: [0.2, 0.6], ...EASY },
  6: { mask: THREE, kinds: [1, 0, 3, 2], units: [20, 34], casual: 0.82, random: [0.1, 0.5], ...EASY },
  7: { mask: FOUR, kinds: [4, 1, 2, 0], units: [26, 40], casual: 0.76, random: [0.05, 0.4], ...REAL },
  8: { mask: HALL, kinds: [2, 3, 1, 4], units: [26, 40], casual: 0.71, random: [0.05, 0.4], ...REAL },
  9: { mask: LAYERS, kinds: [0, 4, 3, 1], units: [26, 40], casual: 0.66, random: [0.03, 0.35], ...REAL },
  10: { mask: DEEP, kinds: [2, 0, 1, 4], units: [30, 45], casual: 0.57, random: [0.01, 0.3], ...HARD },
  11: { mask: PILLARS, kinds: [3, 1, 0, 2], units: [30, 45], casual: 0.53, random: [0.01, 0.3], ...HARD },
  12: { mask: SIX, kinds: [0, 1, 2, 3, 4], units: [30, 45], casual: 0.48, random: [0.01, 0.3], ...HARD },
};

const id = Number(process.argv[2]);
const seed = Number(process.argv[3] ?? 1);
const until = Date.now() + 1000 * Number(process.argv[4] ?? 60);
const p = PLANS[id]!;
let rnd = seeded(seed * 7919 + id * 104729);
const cols = p.mask[0]!.length;
const cells = [...p.mask.join('')];

/** Patches of a few tags at the same depth in the same room; each has one colour. */
const patches: number[][] = [];
const roomOf: number[] = [];

{
  const room = cells.map(() => -1);
  let rooms = 0;
  cells.forEach((ch, c) => {
    if (ch !== 'o' || room[c] !== -1) return;
    const todo = [c];
    room[c] = rooms;
    for (let at = todo.pop(); at !== undefined; at = todo.pop())
      for (const m of neighbours(at, cols, cells.length)) if (cells[m] === 'o' && room[m] === -1) (room[m] = rooms), todo.push(m);
    rooms++;
  });

  const depth: number[] = cells.map((ch) => (ch === '.' ? 0 : -1));
  for (let k = 1, more = true; more; k++) {
    const ring = cells.flatMap((ch, c) => {
      if (ch !== 'o' || depth[c] !== -1) return [];
      const near = neighbours(c, cols, cells.length);
      return near.length < 4 || near.some((n) => cells[n] !== '#' && depth[n]! >= 0 && depth[n]! < k) ? [c] : [];
    });
    for (const c of ring) depth[c] = k;
    more = ring.length > 0;
    for (let r = 0; r < rooms; r++) {
      const own = ring.filter((c) => room[c] === r);
      if (!own.length) continue;
      const had = patches.length;
      // A ring falls into stretches of a few tags, going down or across.
      const down = rnd(2) === 0;
      own.sort((a, b) => (down ? a - b : (a % cols) - (b % cols) || a - b));
      const pieces = Math.max(1, Math.round(own.length / (cells.length > 100 ? 5 + rnd(4) : 4 + rnd(3))));
      for (let i = 0; i < pieces; i++) patches.push(own.slice(Math.round((own.length * i) / pieces), Math.round((own.length * (i + 1)) / pieces)));
      while (roomOf.length < patches.length) roomOf.push(r);
      if (patches.length === had) throw new Error('empty patch');
    }
  }
}

interface Draft { colour: number[]; lanes: { kind: number; share: number }[][] }
const standing = (d: Draft): number[] => d.colour.reduce((a, k, i) => ((a[k]! += patches[i]!.length), a), [0, 0, 0, 0, 0]);
const shares = (d: Draft): number[] => d.lanes.flat().reduce((a, u) => ((a[u.kind]! += u.share), a), [0, 0, 0, 0, 0]);
const toDef = (d: Draft): LevelDef => {
  const out = [...cells];
  patches.forEach((own, i) => own.forEach((c) => (out[c] = String(d.colour[i]))));
  return { id, rows: p.mask.map((_, r) => out.slice(r * cols, (r + 1) * cols).join('')), lanes: d.lanes.map((l) => l.map((u) => `${u.kind}:${u.share}`).join(' ')) };
};
const valid = (d: Draft): boolean => {
  const st = standing(d);
  const sh = shares(d);
  const all = d.lanes.flat();
  return (
    p.kinds.every((k) => st[k]! >= 4 && sh[k]! >= 3 && (id < 4 ? sh[k] === st[k] : sh[k]! <= st[k]!)) && all.length >= p.units[0] && all.length <= p.units[1] &&
    all.every((u) => u.share >= 1 && u.share <= 12) && d.lanes.every((l) => l.length >= 3 && l.length <= 15)
  );
};

/** Below level 4 the shares add up to the tags, colour by colour. */
function even(d: Draft): void {
  const st = standing(d);
  const sh = shares(d);
  for (const u of d.lanes.flat()) {
    const want = Math.max(1, Math.min(12, u.share + st[u.kind]! - sh[u.kind]!));
    sh[u.kind]! += want - u.share;
    u.share = want;
  }
}
const first = (): Draft => {
  for (;;) {
    const colour = patches.map(() => p.kinds[rnd(p.kinds.length)]!);
    const lanes: Draft['lanes'] = [[], [], []];
    const n = p.units[0] + rnd(p.units[1] - p.units[0] + 1);
    for (let i = 0; i < n; i++) lanes[i % 3]!.push({ kind: i < p.kinds.length ? p.kinds[i]! : p.kinds[rnd(p.kinds.length)]!, share: 2 + rnd(5) });
    const d = { colour, lanes };
    if (id < 4) even(d);
    if (valid(d)) return d;
  }
};
const mutate = (old: Draft): Draft => {
  for (;;) {
    const d: Draft = { colour: [...old.colour], lanes: old.lanes.map((l) => l.map((u) => ({ ...u }))) };
    for (let n = 1 + rnd(3); n > 0; n--) {
      const a = d.lanes[rnd(3)]!;
      const b = d.lanes[rnd(3)]!;
      const i = rnd(a.length);
      const j = rnd(b.length);
      const what = rnd(10);
      if (what < 3) d.colour[rnd(patches.length)] = p.kinds[rnd(p.kinds.length)]!;
      else if (what < 6 && a[i] && b[j]) [a[i], b[j]] = [b[j]!, a[i]!];
      else if (what < 8 && a[i]) a[i]!.share += rnd(2) ? 1 : -1;
      else if (what === 8 && a[i]) a[i]!.kind = p.kinds[rnd(p.kinds.length)]!;
      else if (rnd(2)) a.splice(i, 1);
      else b.splice(j, 0, { kind: p.kinds[rnd(p.kinds.length)]!, share: 2 + rnd(5) });
    }
    if (id < 4) even(d);
    if (valid(d)) return d;
  }
};

const off = (x: number, [a, b]: readonly [number, number]) => Math.max(0, a - x, x - b);
const tags = cells.filter((c) => c === 'o').length;
interface Judged { cost: number; note: string }
const HOPELESS: Judged = { cost: Infinity, note: '' };
const MIDDLE = casual(CASUAL.middle);
const EAGER = casual(CASUAL.eager);
const least = (x: number, want: number, weight: number) => (Math.max(0, want - x) / want) * weight;
/** Few plays first; gives up as soon as it is worse than `worst`. */
function judge(d: Draft, worst: number): Judged {
  const def = toDef(d);
  const b = board(def);
  const goal = b.short(b.start);
  const missing = standing(d).map((n, k) => n - shares(d)[k]!);
  const chaining = (n: number) => {
    const plays = many(b, MIDDLE, n);
    const a = average(plays);
    const c = chains(b, plays);
    const cost =
      least(c.longest, p.longest, 14) + least(c.threes, p.threes, 14) + least(a.pairs, p.pairs, 8) + least(a.taps, p.taps, 12) + off(c.most, [0, p.most]) * 40 +
      off(a.win, [p.casual - 0.025, p.casual + 0.025]) * 25 + (id > 3 ? off(goal / Math.max(1, a.burnt), [0.36, 0.5]) * 15 : 0);
    return { a, c, cost };
  };
  // Not all of the shortage in one colour.
  const base = id > 3 ? Math.max(0, 3 - missing.filter((m) => m > 0).length) * 0.7 + Math.max(0, Math.max(...missing) - goal * 0.6) * 0.15 : 0;
  if (base > worst) return HOPELESS;
  if (chaining(24).cost * 0.75 - 0.6 + base > worst) return HOPELESS;
  const { a, c, cost: x } = chaining(300);
  let cost = base + x;
  if (cost > worst) return HOPELESS;
  const f = (x: number) => x.toFixed(2);
  const head = `goal ${goal}/${tags} ${missing} | casual ${f(a.win)} burns ${a.burnt.toFixed(0)} | longest ${f(c.longest)} threes ${f(c.threes)} pairs ${f(a.pairs)} most ${f(c.most)} taps ${f(a.taps)}`;
  if (id < 4) {
    cost += anyOrder(b).losable ? 6 : 0;
    return { cost, note: `${head} | units ${d.lanes.flat().length}` };
  }
  const wild = average(many(b, random, 150));
  const s = average(many(b, sender, 150));
  const e = chains(b, many(b, EAGER, 100));
  cost += off(wild.win, p.random) * 10 + off(s.win, [0, 0.4 * p.casual]) * 12 + Math.max(0, 1.2 - e.spread) * 2;
  return { cost, note: `${head} | random ${f(wild.win)} sender ${f(s.win)} | eager longest ${f(e.longest)}±${f(e.spread)} | units ${d.lanes.flat().length}` };
}

/** An earlier result, taken apart again. */
function earlier(file: string): Draft {
  const lines = readFileSync(file, 'utf8').trim().split('\n');
  const rows = lines.slice(1, -1).join('');
  const lanes = JSON.parse(lines.at(-1)!) as string[];
  rnd = seeded(Number(process.argv[6] ?? 1));
  return { colour: patches.map((own) => Number(rows[own[0]!])), lanes: lanes.map((l) => l.split(' ').map((u) => ({ kind: Number(u.split(':')[0]), share: Number(u.split(':')[1]) }))) };
}
const from = process.argv[5] ? earlier(process.argv[5]) : null;

let best = { cost: Infinity, note: '', def: null as LevelDef | null };
while (Date.now() < until && best.cost > 0.05) {
  let d = from ?? first();
  let now = judge(d, Infinity);
  let stale = 0;
  while (Date.now() < until && stale < 900 && now.cost > 0.05) {
    const next = mutate(d);
    // Now and then a slightly worse one is let through.
    const slack = rnd(12) === 0 ? 0.6 : 0;
    const j = judge(next, now.cost + slack);
    if (j.cost < now.cost - 1e-9) stale = 0;
    else stale++;
    if (j.cost <= now.cost + slack) (d = next), (now = j);
    if (now.cost < best.cost) best = { ...now, def: toDef(d) };
  }
}
console.log(`level ${id} seed ${seed} ${join} cost ${best.cost.toFixed(2)} | ${best.note}`);
console.log(best.def?.rows.join('\n'));
console.log(JSON.stringify(best.def?.lanes));
