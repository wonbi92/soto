/**
 * Proposes levels: `npx tsx scripts/gen.ts <level> [seed] [seconds]` improves one random level step by step towards the targets below.
 * What was chosen is frozen in src/content/levels.ts; nothing is generated while playing.
 */
import { neighbours, seeded, type LevelDef } from '../src/core';
import { board, casual, CASUAL, fewestPairs, random, sender, solve } from './bot';
import { afterFirst, average, many, slack } from './measure';

const TWO = ['..ooo#ooo..', 'o.ooo#ooo.o', 'ooooo#ooooo', '.oooo#oooo.', '.oooo#oooo.', '.oooo#oooo.', '.oooo#oooo.', '.oooo#oooo.', '.oooo#oooo.'];
const STOREYS = ['..ooooooo..', 'o.ooooooo.o', 'ooooooooooo', '.ooooooooo.', '.#########.', '.ooooooooo.', '.ooooooooo.', '.ooooooooo.', '.ooooooooo.'];
const THREE = ['..ooooooo..', 'o.ooooooo.o', 'ooooooooooo', '.#########.', '.oooo#oooo.', '.oooo#oooo.', '.oooo#oooo.', '.oooo#oooo.', '.oooo#oooo.', '.#########.'];
const FOUR = ['...ooo#ooo...', 'o.oooo#oooo.o', 'oooooo#oooooo', '.ooooo#ooooo.', '.###########.', '.ooooo#ooooo.', '.ooooo#ooooo.', '.ooooo#ooooo.', '.ooooo#ooooo.', '.ooooo#ooooo.'];
const HALL = ['...ooooooo...', 'o.#########.o', 'ooo#ooooo#ooo', '.oo#ooooo#oo.', '.oo#ooooo#oo.', '.oo#ooooo#oo.', '.oo#ooooo#oo.', '.oo#ooooo#oo.', '.oo#ooooo#oo.', '.oo#ooooo#oo.'];
const LAYERS = ['...ooooooo...', 'o.ooooooooo.o', 'ooooooooooooo', '.###########.', '.ooooo#ooooo.', '.ooooo#ooooo.', '.ooooo#ooooo.', '.###########.', '.ooooooooooo.', '.ooooooooooo.', '.ooooooooooo.'];
const DEEP = [...FOUR, '.###########.'];
const PILLARS = ['...ooooooo...', 'o.ooooooooo.o', 'ooooooooooooo', '.###########.', '.ooo#ooo#ooo.', '.ooo#ooo#ooo.', '.ooo#ooo#ooo.', '.ooo#ooo#ooo.', '.ooo#ooo#ooo.', '.ooo#ooo#ooo.', '.ooo#ooo#ooo.'];
const SIX = ['...ooo#ooo...', 'o.oooo#oooo.o', 'oooooo#oooooo', '.###########.', '.ooooo#ooooo.', '.ooooo#ooooo.', '.ooooo#ooooo.', '.###########.', '.ooooo#ooooo.', '.ooooo#ooooo.', '.ooooo#ooooo.'];

interface Plan {
  mask: string[];
  kinds: number[];
  units: [number, number];
  /** Wanted wins of the middle casual bot, and of random play. */
  casual: number;
  random: [number, number];
  /** At least this share of taps should keep the level winnable. */
  slack: number;
}
const plan = (mask: string[], kinds: number[], units: [number, number], casual: number, random: [number, number], slack: number): Plan => ({ mask, kinds, units, casual, random, slack });
const PLANS: Record<number, Plan> = {
  4: plan(TWO, [2, 0, 1], [9, 13], 0.91, [0.38, 0.58], 0.82),
  5: plan(STOREYS, [3, 2, 4], [9, 13], 0.87, [0.37, 0.57], 0.82),
  6: plan(THREE, [1, 0, 3, 2], [10, 14], 0.81, [0.28, 0.43], 0.78),
  7: plan(FOUR, [4, 1, 2, 0], [12, 17], 0.75, [0.18, 0.29], 0.7),
  8: plan(HALL, [2, 3, 1, 4], [12, 17], 0.7, [0.15, 0.27], 0.68),
  9: plan(LAYERS, [0, 4, 3, 1], [13, 18], 0.64, [0.13, 0.25], 0.67),
  10: plan(DEEP, [2, 0, 1, 4], [14, 20], 0.56, [0.07, 0.14], 0.6),
  11: plan(PILLARS, [3, 1, 0, 2], [15, 20], 0.51, [0.06, 0.14], 0.58),
  12: plan(SIX, [0, 1, 2, 3, 4], [16, 21], 0.45, [0.05, 0.13], 0.57),
};

const id = Number(process.argv[2]);
const seed = Number(process.argv[3] ?? 1);
const until = Date.now() + 1000 * Number(process.argv[4] ?? 60);
const p = PLANS[id]!;
const rnd = seeded(seed * 7919 + id * 104729);
const cols = p.mask[0]!.length;
const cells = [...p.mask.join('')];

/** Patches of tags at the same depth in the same room; each has one colour, or two halves with one each. */
const patches: number[][] = [];
const roomOf: number[] = [];
let roomCount = 0;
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
  roomCount = rooms;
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
      if (own.length < 6 || rnd(3) === 0) patches.push(own);
      else {
        // Split where the ring is halfway, going down or across.
        const down = rnd(2) === 0;
        own.sort((a, b) => (down ? a - b : (a % cols) - (b % cols) || a - b));
        patches.push(own.slice(0, own.length >> 1), own.slice(own.length >> 1));
      }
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
    p.kinds.every((k) => st[k]! >= 5 && sh[k]! >= 3 && sh[k]! <= st[k]!) && all.length >= p.units[0] && all.length <= p.units[1] &&
    all.every((u) => u.share >= 2 && u.share <= 10) && d.lanes.every((l) => l.length >= 3 && l.length <= 7)
  );
};

const first = (): Draft => {
  for (;;) {
    const colour = patches.map(() => p.kinds[rnd(p.kinds.length)]!);
    const lanes: Draft['lanes'] = [[], [], []];
    const n = p.units[0] + rnd(p.units[1] - p.units[0] + 1);
    for (let i = 0; i < n; i++) lanes[i % 3]!.push({ kind: i < p.kinds.length ? p.kinds[i]! : p.kinds[rnd(p.kinds.length)]!, share: 3 + rnd(4) });
    const d = { colour, lanes };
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
      else b.splice(j, 0, { kind: p.kinds[rnd(p.kinds.length)]!, share: 3 + rnd(4) });
    }
    if (valid(d)) return d;
  }
};

const off = (x: number, [a, b]: readonly [number, number]) => Math.max(0, a - x, x - b);
const tags = cells.filter((c) => c === 'o').length;
interface Judged { cost: number; note: string }
const HOPELESS: Judged = { cost: Infinity, note: '' };
const MIDDLE = casual(CASUAL.middle);
/** Cheap tests first; gives up as soon as it is worse than `worst`. */
function judge(d: Draft, worst: number): Judged {
  const b = board(toDef(d));
  const goal = b.short(b.start);
  const missing = standing(d).map((n, k) => n - shares(d)[k]!);
  // A little of several colours, and in every room a good part of the tags is of a colour that is short: any fire there helps.
  let cost = missing.reduce((n, m) => n + Math.max(0, m - 7), 0) * 0.3 + Math.max(0, 2 - missing.filter((m) => m > 0).length) * 2;
  for (let r = 0; r < roomCount; r++) {
    let all = 0;
    let short = 0;
    patches.forEach((own, i) => {
      if (roomOf[i] !== r) return;
      all += own.length;
      if (missing[d.colour[i]!]! > 0) short += own.length;
    });
    cost += Math.max(0, 0.45 - short / all) * 4;
  }
  if (cost > worst) return HOPELESS;
  const c = average(many(b, MIDDLE, 60));
  cost += off(c.win, [p.casual - 0.02, p.casual + 0.02]) * 40 + off(goal / Math.max(1, c.burnt), [0.36, 0.5]) * 25;
  if (cost > worst) return HOPELESS;
  const r = average(many(b, random, 100));
  const s = average(many(b, sender, 100));
  cost += off(r.win, p.random) * 25 + off(s.win, [0, 0.3 * p.casual]) * 15;
  if (cost > worst) return HOPELESS;
  // Closer now, so with more plays.
  const more = average(many(b, MIDDLE, 400));
  const wild = average(many(b, random, 600));
  cost += off(wild.win, p.random) * 25;
  const late = afterFirst(b, MIDDLE, 150);
  const after = late.plays.length ? average(late.plays).win : 1;
  cost += off(more.win, [p.casual - 0.02, p.casual + 0.02]) * 40 + off(after, [0, p.casual - 0.12]) * (id > 5 ? 12 : 2);
  // Pairs should be common without anybody planning them, and the number to burn worth a look.
  cost += Math.max(0, 0.45 - late.plays.length / 150) * 6 + Math.max(0, 7 + id / 3 - goal) * 0.2;
  if (cost > worst) return HOPELESS;
  const free = slack(b, MIDDLE, 30, 60_000);
  if (!free.settled) return HOPELESS;
  cost += off(free.mean, [p.slack, 1]) * 40;
  // Playing on for long after it is already lost is no fun.
  cost += off(free.early, [0, 5]) * 0.25;
  const f = (x: number) => x.toFixed(2);
  return { cost, note: `goal ${goal}/${tags} ${missing} | casual ${f(more.win)} burns ${more.burnt.toFixed(0)} | random ${f(wild.win)} sender ${f(s.win)} after ${f(after)} (${late.plays.length}/150) | slack ${f(free.mean)} tightest ${f(free.tightest)} early ${free.early} | units ${d.lanes.flat().length}` };
}

let nearest = { cost: Infinity, note: '', def: null as LevelDef | null };
let kept: { cost: number; note: string; def: LevelDef } | null = null;
while (Date.now() < until && !(kept && kept.cost < 0.05)) {
  let d = first();
  let now = judge(d, Infinity);
  let stale = 0;
  while (Date.now() < until && stale < 700 && now.cost > 0.05) {
    const next = mutate(d);
    // Now and then a slightly worse one is let through.
    const slack = rnd(12) === 0 ? 0.6 : 0;
    const j = judge(next, now.cost + slack);
    if (j.cost < now.cost - 1e-9) stale = 0;
    else stale++;
    if (j.cost <= now.cost + slack) (d = next), (now = j);
    if (now.cost < nearest.cost) nearest = { ...now, def: toDef(d) };
    if (now.cost < 2 && now.cost < (kept?.cost ?? Infinity) - 0.05) {
      const easy = solve(board(toDef(d)), { pairs: id < 10 ? 1 : 2, limit: 200_000 });
      if (!easy.order) {
        now = { ...now, cost: now.cost + 1.5 };
        continue;
      }
      kept = { ...now, def: toDef(d) };
    }
  }
}
if (!kept) console.log(`level ${id} seed ${seed}: nothing; nearest ${nearest.cost.toFixed(2)} ${nearest.note}\n${nearest.def?.rows.join('\n')}\n${JSON.stringify(nearest.def?.lanes)}`);
else {
  const b = board(kept.def);
  console.log(`level ${id} seed ${seed} cost ${kept.cost.toFixed(2)} fewest pairs ${fewestPairs(b, 1_000_000)} | ${kept.note}`);
  console.log(kept.def.rows.join('\n'));
  console.log(JSON.stringify(kept.def.lanes));
}
