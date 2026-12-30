/**
 * Proposes levels: `npx tsx scripts/gen.ts <level> [seeds]` prints the best few for the targets below.
 * What was chosen is frozen in src/content/levels.ts; nothing is generated while playing.
 */
import { createGame, neighbours, seeded, type LevelDef } from '../src/core';
import { exhaust, solve } from './bot';
import { measure } from './measure';

const SMALL = ['..####..', '#.####.#', '########', '.######.', '.######.', '.######.', '.######.'];
const MIDDLE = ['..######..', '#.######.#', '##########', '.########.', '.########.', '.########.', '.########.', '.########.', '.########.'];
const LARGE = ['...######...', '#.########.#', '############', '############', '.##########.', '.##########.', '.##########.', '.##########.', '.##########.', '.##########.', '.##########.'];

interface Plan {
  mask: string[];
  kinds: number[];
  /** Colour patches per ring, and the average share of a talisman. */
  arcs: number;
  share: number;
  /** Wanted share of wins for the random player, and least ignitions for the holding one. */
  random: [number, number];
  ignitions: number;
  chain: number;
  mirror?: boolean;
  /** How far talismans of deep colours are pushed to the front of the lanes. */
  bury?: number;
  /** All three heads start buried, so the first ignition is certain. */
  buried?: boolean;
}
const PLANS: Plan[] = [
  { mask: SMALL, kinds: [1, 0], arcs: 2, share: 7, random: [1, 1], ignitions: 0, chain: 0, mirror: true },
  { mask: SMALL, kinds: [0, 2, 1], arcs: 2, share: 7, random: [1, 1], ignitions: 0, chain: 0, mirror: true },
  { mask: SMALL, kinds: [3, 1, 0], arcs: 1, share: 7, random: [1, 1], ignitions: 1, chain: 1, buried: true, mirror: true },
  { mask: MIDDLE, kinds: [2, 0, 1], arcs: 2, share: 8, random: [1, 1], ignitions: 3, chain: 2, mirror: true, bury: 2 },
  { mask: MIDDLE, kinds: [3, 2, 4], arcs: 2, share: 8, random: [1, 1], ignitions: 3, chain: 2, bury: 2 },
  { mask: MIDDLE, kinds: [1, 0, 3, 2], arcs: 2, share: 7, random: [1, 1], ignitions: 3, chain: 3, bury: 2 },
  { mask: MIDDLE, kinds: [4, 1, 2, 0], arcs: 2, share: 7, random: [1, 1], ignitions: 4, chain: 3, mirror: true, bury: 2 },
  { mask: MIDDLE, kinds: [2, 3, 1, 4], arcs: 3, share: 7, random: [1, 1], ignitions: 4, chain: 3, bury: 3 },
  { mask: MIDDLE, kinds: [0, 4, 3, 1], arcs: 2, share: 6, random: [1, 1], ignitions: 4, chain: 3, mirror: true, bury: 3 },
  { mask: LARGE, kinds: [2, 0, 1, 4], arcs: 2, share: 7, random: [0.5, 0.65], ignitions: 5, chain: 3, mirror: true, bury: 4 },
  { mask: LARGE, kinds: [3, 1, 0, 2], arcs: 2, share: 8, random: [0.88, 0.97], ignitions: 5, chain: 4, mirror: true, bury: 2 },
  { mask: LARGE, kinds: [0, 1, 2, 3, 4], arcs: 2, share: 6, random: [0.22, 0.4], ignitions: 7, chain: 5, bury: 4 },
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
  const cols = p.mask[0]!.length;
  const d = depths(p.mask);
  const tags: (number | null)[] = d.map(() => null);
  let last: number[] = [];
  for (let k = 1; k <= Math.max(...d); k++) {
    const colours: number[] = [];
    for (let i = 0; i < p.arcs; i++) {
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
      tags[c] = colours[Math.min(p.arcs - 1, Math.floor((angle % 1.0001) * p.arcs))]!;
    }
    last = colours;
  }
  const units: string[] = [];
  for (const kind of p.kinds) {
    let left = tags.filter((t) => t === kind).length;
    while (left > 0) {
      let n = p.share - 2 + rnd(5);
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
const found: { score: number; def: LevelDef; note: string }[] = [];
const off = (x: number, [a, b]: [number, number]) => Math.max(0, a - x, x - b);
for (let seed = 1 + Number(process.argv[4] ?? 0); seed <= Number(process.argv[3] ?? 2000) + Number(process.argv[4] ?? 0); seed++) {
  const def = propose(id, seed);
  const used = new Set(def.rows.join('').replaceAll('.', ''));
  const outer = createGame(def);
  if (used.size !== plan.kinds.length) continue;
  const units = def.lanes.flatMap((l) => l.split(' '));
  if (units.length > 21 || units.some((u) => Number(u.split(':')[1]) > 12)) continue;
  const heads = def.lanes.map((l) => Number(l[0]));
  const exposed = new Set(outer.tags.filter((t, c) => t !== null && neighbours(c, outer.cols, outer.tags.length).some((n) => outer.tags[n] === null)));
  const buried = heads.filter((h) => !exposed.has(h as never)).length;
  if (plan.buried ? buried !== 3 : id < 3 ? buried > (id === 1 ? 0 : 1) : buried === 0) continue;
  const quick = measure(def, true, 60);
  if (off(quick.random.win, plan.random) > (id < 10 ? 0 : 0.12) || !quick.bold.won || quick.bold.best < plan.chain || quick.bold.ignitions < plan.ignitions) continue;
  let note = '';
  if (id < 10) {
    const x = exhaust(createGame(def));
    const y = exhaust(createGame(def, { fire: false }));
    if (x.losable || y.losable || (id === 3 && x.minIgnitions < 1)) continue;
    note = `min ignitions ${x.minIgnitions}`;
  }
  const m = measure(def, true, 300);
  const plain = measure(def, false, 100);
  if (!solve(createGame(def)) || !solve(createGame(def, { fire: false }))) continue;
  const score = (id < 3 ? -5 * m.random.ignitions : 0) + off(m.random.win, plan.random) * -40 + Math.min(m.bold.ignitions - m.safe.ignitions, 5) + Math.min(m.safe.ignitions, 1.5) * 2 + m.bold.best * (id === 12 ? 1.5 : 0.7) + Math.min(m.safe.win, 0.95) * 3 - units.length * 0.05;
  found.push({ score, def, note: `${note} random ${m.random.win} ign ${m.random.ignitions.toFixed(1)} | safe ${m.safe.win} ign ${m.safe.ignitions.toFixed(1)} | bold ign ${m.bold.ignitions} chain ${m.bold.best} taps ${m.bold.taps} | off random ${plain.random.win} | units ${units.length}` });
}
for (const f of found.sort((a, b) => b.score - a.score).slice(0, 4)) {
  console.log(f.score.toFixed(1), f.note);
  console.log(f.def.rows.join('\n'));
  console.log(JSON.stringify(f.def.lanes));
}
console.log(`level ${id}: ${found.length} fit`);
