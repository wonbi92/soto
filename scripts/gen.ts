/**
 * Proposes levels: `npx tsx scripts/gen.ts <level> [seed] [seconds]` improves one random level step by step towards the targets below.
 * What was chosen is frozen in src/content/levels.ts; nothing is generated while playing.
 */
import { neighbours, seeded, type LevelDef } from '../src/core';
import { board, fewestPairs, owner, random, sender, solve } from './bot';
import { afterFirst, average, many } from './measure';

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
  /** At most this share of wins for random play, and for careless play after the first pair. */
  random: number;
  after: number;
  /** The fewest pairs of any winning line. */
  pairs: number;
  /** Wanted wins of the owner-style bot at look-ahead 1, 2 and 4: [from, to]. */
  near: [number, number];
  mid: [number, number];
  far: [number, number];
}
const EASY = { random: 0.3, after: 0.45, pairs: 1, near: [0.8, 1], mid: [0.95, 1], far: [1, 1] } as const;
const REAL = { random: 0.1, after: 0.25, pairs: 2, near: [0.3, 0.8], mid: [0.7, 1], far: [0.95, 1] } as const;
const HARD = { random: 0.03, after: 0.12, pairs: 3, near: [0, 0.3], mid: [0.15, 0.6], far: [0.75, 1] } as const;
const plan = (mask: string[], kinds: number[], units: [number, number], of: object): Plan => ({ mask, kinds, units, ...of }) as Plan;
const PLANS: Record<number, Plan> = {
  4: plan(TWO, [2, 0, 1], [9, 12], EASY),
  5: plan(STOREYS, [3, 2, 4], [9, 12], EASY),
  6: plan(THREE, [1, 0, 3, 2], [11, 14], { ...EASY, after: 0.3 }),
  7: plan(FOUR, [4, 1, 2, 0], [12, 16], REAL),
  8: plan(HALL, [2, 3, 1, 4], [12, 16], REAL),
  9: plan(LAYERS, [0, 4, 3, 1], [13, 17], REAL),
  10: plan(DEEP, [2, 0, 1, 4], [15, 20], HARD),
  11: plan(PILLARS, [3, 1, 0, 2], [15, 20], HARD),
  12: plan(SIX, [0, 1, 2, 3, 4], [16, 21], HARD),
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
      if (own.length < 6 || rnd(3) === 0) patches.push(own);
      else {
        // Split where the ring is halfway, going down or across.
        const down = rnd(2) === 0;
        own.sort((a, b) => (down ? a - b : (a % cols) - (b % cols) || a - b));
        patches.push(own.slice(0, own.length >> 1), own.slice(own.length >> 1));
      }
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
    all.every((u) => u.share >= 2 && u.share <= 9) && d.lanes.every((l) => l.length >= 3 && l.length <= 7)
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
/** Cheap tests first; gives up as soon as it is worse than `worst`. */
function judge(d: Draft, worst: number): Judged {
  const def = toDef(d);
  const b = board(def);
  const goal = b.short(b.start);
  const missing = standing(d).map((n, k) => n - shares(d)[k]!);
  // A few colours that are clearly short, not a little of everything.
  let cost = off(goal / tags, [0.24, 0.5]) * 40 + missing.filter((n) => n > 0 && n < 4).length * 0.5 + Math.max(0, missing.filter((n) => n > 0).length - (id < 7 ? 2 : 3)) * 0.8;
  if (cost > worst) return HOPELESS;
  const r = average(many(b, random, 80));
  const s = average(many(b, sender, 80));
  cost += off(r.win, [0, p.random]) * 30 + s.win * 40;
  if (cost > worst) return HOPELESS;
  const near = average(many(b, owner(1), 24));
  cost += off(near.win, p.near) * 12;
  if (cost > worst) return HOPELESS;
  const plays = many(b, owner(2), 24);
  const mid = average(plays);
  cost += off(mid.win, p.mid) * 14;
  if (cost > worst) return HOPELESS;
  const late = afterFirst(b, owner(2), 40);
  const after = late.plays.length ? average(late.plays).win : 1;
  const early = afterFirst(b, random, 150);
  const afterR = early.plays.length ? average(early.plays).win : 1;
  cost += off(after, [0, p.after]) * 25 + off(afterR, [0, p.after]) * 10 + Math.max(0, 8 - late.plays.length) * 0.3;
  if (cost > worst) return HOPELESS;
  const deep = many(b, owner(4), id < 7 ? 6 : 10);
  const far = average(deep);
  cost += off(far.win, p.far) * 25;
  const won = [...deep, ...plays].filter((x) => x.won);
  const best = won.length ? average(won) : null;
  if (best) cost += off(goal / best.burnt, [0.5, 0.67]) * 15 + (Math.max(0, p.pairs + 0.6 - best.pairs) * 1.5 + Math.max(0, ...won.map((x) => p.pairs - x.pairs))) * (id < 6 ? 3 : 1);
  else cost += 20;
  const f = (x: number) => x.toFixed(2);
  return { cost, note: `goal ${goal}/${tags} | random ${f(r.win)} sender ${f(s.win)} | owner ${f(near.win)} ${f(mid.win)} ${f(far.win)} | after ${f(after)} (${late.plays.length}/40) random ${f(afterR)} (${early.plays.length}/150) | burnt ${best?.burnt.toFixed(0)} pairs ${best?.pairs.toFixed(1)} full ${f(near.full)} units ${d.lanes.flat().length}` };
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
    if (now.cost < 1.2 && now.cost < (kept?.cost ?? Infinity) - 0.05) {
      // The proof: no winning line with fewer pairs, and one that never parks more than two.
      const b = board(toDef(d));
      const fewer = solve(b, { pairs: p.pairs - 1, limit: 400_000 });
      if (fewer.order || !fewer.done || !solve(b, { parked: 2, limit: 400_000 }).order) {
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
