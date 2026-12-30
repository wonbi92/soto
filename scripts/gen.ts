/**
 * Proposes levels: `npx tsx scripts/gen.ts <level> [seeds] [first seed] [pair]` prints the best few for the targets below.
 * What was chosen is frozen in src/content/levels.ts; nothing is generated while playing.
 */
import { createGame, neighbours, reaches, seeded, type LevelDef, type Mode } from '../src/core';
import { bold, duo, exhaust, solve } from './bot';
import { measure, type Row } from './measure';

const SMALL = ['..####..', '#.####.#', '########', '.######.', '.######.', '.######.', '.######.'];
const MIDDLE = ['..######..', '#.######.#', '##########', '.########.', '.########.', '.########.', '.########.', '.########.', '.########.'];
const LARGE = ['...######...', '#.########.#', '############', '############', '.##########.', '.##########.', '.##########.', '.##########.', '.##########.', '.##########.', '.##########.'];

interface Plan {
  mask: string[];
  kinds: number[];
  /** Colour patches per ring, and the average share of a talisman. */
  arcs: number;
  share: number;
  /** Wanted share of wins for the random player. */
  random: [number, number];
  mirror?: boolean;
  /** How far talismans of deep colours are pushed to the front of the lanes. */
  bury?: number;
  /** All three heads start buried, so the first ignition is certain. */
  buried?: boolean;
}
const PLANS: Plan[] = [
  { mask: SMALL, kinds: [1, 0], arcs: 2, share: 7, random: [1, 1], mirror: true },
  { mask: SMALL, kinds: [0, 2, 1], arcs: 2, share: 7, random: [1, 1], mirror: true },
  { mask: SMALL, kinds: [3, 1, 0], arcs: 1, share: 7, random: [1, 1], buried: true, mirror: true },
  { mask: MIDDLE, kinds: [2, 0, 1], arcs: 2, share: 7, random: [1, 1], buried: true, mirror: true, bury: 2 },
  { mask: MIDDLE, kinds: [3, 2, 4], arcs: 2, share: 7, random: [1, 1], buried: true, mirror: true, bury: 2 },
  { mask: MIDDLE, kinds: [1, 0, 3, 2], arcs: 2, share: 7, random: [0.86, 0.94], bury: 2 },
  { mask: MIDDLE, kinds: [4, 1, 2, 0], arcs: 2, share: 7, random: [0.86, 0.94], mirror: true, bury: 2 },
  { mask: MIDDLE, kinds: [2, 3, 1, 4], arcs: 2, share: 7, random: [0.72, 0.84], bury: 3 },
  { mask: MIDDLE, kinds: [0, 4, 3, 1], arcs: 2, share: 6, random: [0.72, 0.84], mirror: true, bury: 3 },
  { mask: LARGE, kinds: [2, 0, 1, 4], arcs: 2, share: 6, random: [0.45, 0.6], mirror: true, bury: 4 },
  { mask: LARGE, kinds: [3, 1, 0, 2], arcs: 2, share: 7, random: [0.86, 0.94], mirror: true, bury: 2 },
  { mask: LARGE, kinds: [0, 1, 2, 3, 4], arcs: 2, share: 6, random: [0.2, 0.36], bury: 4 },
];

function depths(mask: string[]): number[] {
  const cols = mask[0]!.length;
  const cells = [...mask.join('')];
  const d: number[] = cells.map((c) => (c === '.' ? 0 : -1));
  for (let k = 1; d.includes(-1); k++) {
    const ring = d.flatMap((v, c) => {
      const near = neighbours(c, cols, d.length);
      return v === -1 && (near.length < 4 || near.some((n) => d[n]! >= 0 && d[n]! < k)) ? [c] : [];
    });
    for (const c of ring) d[c] = k;
  }
  return d;
}

function propose(id: number, seed: number): LevelDef {
  const p = PLANS[id - 1]!;
  const rnd = seeded(seed * 7919 + id * 104729);
  // From level 3 on, half of the boards are nested frames: there one colour clearly opens the next.
  const arcs = id > 2 && rnd(2) ? 1 : p.arcs;
  const cols = p.mask[0]!.length;
  const d = depths(p.mask);
  const tags: (number | null)[] = d.map(() => null);
  let last: number[] = [];
  for (let k = 1; k <= Math.max(...d); k++) {
    const colours: number[] = [];
    for (let i = 0; i < arcs; i++) {
      const fresh = p.kinds.filter((c) => !colours.includes(c));
      const other = fresh.filter((c) => !last.includes(c));
      const from = other.length && rnd(10) < 9 ? other : fresh;
      colours.push(from[rnd(from.length)]!);
    }
    const turn = rnd(100) / 100;
    for (let c = 0; c < d.length; c++) {
      if (d[c] !== k) continue;
      const x = (c % cols) - (cols - 1) / 2;
      const y = Math.floor(c / cols) - (p.mask.length - 1) / 2;
      const angle = p.mirror ? Math.atan2(Math.abs(x), y) / Math.PI : (Math.atan2(y, x) / Math.PI + 1) / 2 + turn;
      tags[c] = colours[Math.min(arcs - 1, Math.floor((angle % 1.0001) * arcs))]!;
    }
    last = colours;
  }
  const units: string[] = [];
  for (const kind of p.kinds) {
    let left = tags.filter((t) => t === kind).length;
    while (left > 0) {
      let n = p.share - 2 + rnd(5);
      if (kind === 4) n = Math.max(3, n - 2); // the widest fire comes in small shares
      if (left - n < 3) n = left;
      units.push(`${kind}:${n}`);
      left -= n;
    }
  }
  for (let i = units.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [units[i], units[j]] = [units[j]!, units[i]!];
  }
  if (p.bury) {
    const deep = p.kinds.map((_, i) => {
      const own = d.filter((_, c) => tags[c] === p.kinds[i]);
      return own.reduce((a, b) => a + b, 0) / own.length;
    });
    const key = new Map(units.map((u, i) => [i, p.bury! * deep[p.kinds.indexOf(Number(u[0]))]! + rnd(100) / 20] as const));
    units.splice(0, units.length, ...units.map((u, i) => [u, key.get(i)!] as const).sort((a, b) => b[1] - a[1]).map(([u]) => u));
  }
  const lanes: string[][] = [[], [], []];
  units.forEach((u, i) => lanes[i % 3]!.push(u));
  const rows = p.mask.map((_, r) => tags.slice(r * cols, (r + 1) * cols).map((t) => t ?? '.').join(''));
  return { id, rows, lanes: lanes.map((l) => l.join(' ')) };
}

const id = Number(process.argv[2]);
const plan = PLANS[id - 1]!;
const MODES: Mode[] = ['shape', 'plain', 'off'];
const found: { score: number; def: LevelDef; note: string }[] = [];
const off = (x: number, [a, b]: [number, number]) => Math.max(0, a - x, x - b);
/** Two kinds, such as 14: the pair the level is meant to show. */
const want = process.argv[5];
const from = 1 + Number(process.argv[4] ?? 0);
for (let seed = from; seed < from + Number(process.argv[3] ?? 2000); seed++) {
  const def = propose(id, seed);
  if (new Set(def.rows.join('').replaceAll('.', '')).size !== plan.kinds.length) continue;
  const units = def.lanes.flatMap((l) => l.split(' '));
  if (units.length > 21 || units.some((u) => Number(u.split(':')[1]) > 12)) continue;
  const start = createGame(def);
  const buried = start.lanes.filter((l) => !reaches(start, l[0]!.kind)).length;
  if (plan.buried ? buried !== 3 : id < 3 ? buried > (id === 1 ? 0 : 1) : buried === 0) continue;
  const quick = measure(def, 'shape', 50);
  if (off(quick.random.win, plan.random) > (id < 6 ? 0 : 0.08) || !quick.bold.win || !quick.duo.win || (id > 3 && !quick.duo.pairs) || (id > 3 && quick.random.paired < 0.5 && quick.safe.paired < 0.5)) continue;
  let least = { ignitions: 0, pairs: 0 };
  if (id < 6) {
    const all = MODES.map((mode) => exhaust(createGame(def, { mode })));
    if (all.some((x) => x.losable) || (id === 3 && MODES.slice(0, 2).some((_, i) => all[i]!.minIgnitions < 1))) continue;
    least = { ignitions: all[0]!.minIgnitions, pairs: all[0]!.minPairs };
  }
  if (MODES.slice(1).some((mode) => !bold(createGame(def, { mode })).won || !duo(createGame(def, { mode })).won)) continue;
  if (MODES.some((mode) => !solve(createGame(def, { mode })))) continue;
  const m = measure(def, 'shape', 200);
  const kinds = new Set([...m.raw.random, ...m.raw.safe].flatMap((r) => r.pairs.map((x) => x.join(''))));
  if (want) {
    // Only boards where this pair is the one that keeps turning up.
    const share = m.raw.random.filter((r) => r.pairs.some((x) => x.join('') === want)).length / 200;
    if (share < 0.35 || !m.raw.duo[0]!.pairs.some((x) => x.join('') === want)) continue;
  }
  const score =
    (id < 3 ? -5 * m.random.ignitions : 0) - off(m.random.win, plan.random) * 40 + least.pairs * 5 + m.random.paired * 4 + m.safe.paired * (id === 4 || id === 5 ? 9 : 3) +
    Math.min(m.random.pairs, 3) + m.duo.pairs * 1.6 + Math.min(kinds.size, 4) * 0.8 + Math.min(m.bold.taps, units.length * 0.75) * 0.25 + m.safe.win * 2;
  const row = (r: Row) => `${r.win.toFixed(2)} ${r.taps.toFixed(1)}t ${r.ignitions.toFixed(1)}f ${r.pairs.toFixed(1)}p(${r.paired.toFixed(2)})`;
  found.push({ score, def, note: `least ${least.ignitions}f ${least.pairs}p | random ${row(m.random)} | safe ${row(m.safe)} | duo ${row(m.duo)} | holds ${row(m.bold)} | pairs ${[...kinds]} | units ${units.length} seed ${seed}` });
}
for (const f of found.sort((a, b) => b.score - a.score).slice(0, 3)) {
  console.log(f.score.toFixed(1), f.note);
  console.log(f.def.rows.join('\n'));
  console.log(JSON.stringify(f.def.lanes));
}
console.log(`level ${id}: ${found.length} fit`);
