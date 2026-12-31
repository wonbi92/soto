/** Where the levels come from: floor plans, patterns for their rooms, and the talismans to go with them. `tsx scripts/houses.ts <level> <seconds> <seed> [house.json]`: with a house only its talismans are tuned. */
import { readFileSync } from 'node:fs';
import { seeded, type LevelDef } from '../src/core';
import { burner, longest, plain, plainBurner, play, random, spread } from './bot';
import { Board } from './fast';

/** Letters are rooms, `#` beams, `.` air. */
const PLANS: Record<number, string[]> = {
  1: ['AAAAAAA', 'AAAAAAA', 'AAAAAAA', 'AAAAAAA', 'AAAAAAA', 'AAAAAAA'],
  2: ['AAAAAAAAAAA', 'AAAAAAAAAAA', 'AAAAAAAAAAA', '###########', '...BBBBB...', '...BBBBB...', '...BBBBB...', '...BBBBB...', '...BBBBB...', '...BBBBB...', '...BBBBB...'],
  3: ['AAAAAAAAAAAA', 'AAAAAAAAAAAA', 'AAAAAAAAAAAA', '############', 'BBBB#CCCCCCC', 'BBBB#CCCCCCC', 'BBBB#CCCCCCC', 'BBBB#CCCCCCC', 'BBBB#CCCCCCC', 'BBBB#CCCCCCC'],
  4: ['AAAAAA#BBBBBB', 'AAAAAA#BBBBBB', 'AAAAAA#BBBBBB', 'AAAAAA#BBBBBB', 'AAAAAA#BBBBBB', 'AAAAAA#BBBBBB', '#############', 'CCCCCCCCCCCCC', 'CCCCCCCCCCCCC', 'CCCCCCCCCCCCC'],
  5: ['AAAA#BBBBBBBB', 'AAAA#BBBBBBBB', 'AAAA#BBBBBBBB', 'AAAA#########', 'AAAA#DDDDDDDD', 'AAAA#DDDDDDDD', '#####DDDDDDDD', 'CCCC#DDDDDDDD', 'CCCC#DDDDDDDD', 'CCCC#DDDDDDDD', 'CCCC#DDDDDDDD'],
  6: ['AAAAAAA#BBBBB', 'AAAAAAA#BBBBB', 'AAAAAAA#BBBBB', 'AAAAAAA#BBBBB', 'AAAAAAA#BBBBB', '#############', 'CCCCC#DDDDDDD', 'CCCCC#DDDDDDD', 'CCCCC#DDDDDDD', 'CCCCC#DDDDDDD', 'CCCCC#DDDDDDD'],
};
/** A room by its cells: x, y from its corner, w and h of it. Letters stand for colours. */
type Pattern = (x: number, y: number, w: number, h: number) => string;
const ring = (x: number, y: number, w: number, h: number): number => Math.min(x, y, w - 1 - x, h - 1 - y);
export const PATTERNS: Record<string, Pattern> = {
  check: (x, y) => ((x + y) % 2 ? 'b' : 'a'),
  check3: (x, y) => 'abc'[(x + y) % 3]!,
  bars: (x) => 'ab'[x % 2]!,
  bars3: (x) => 'abc'[x % 3]!,
  wide: (x) => 'ab'[Math.floor(x / 2) % 2]!,
  rows: (_, y) => 'ab'[y % 2]!,
  rows3: (_, y) => 'abc'[y % 3]!,
  thick: (_, y) => 'ab'[Math.floor(y / 2) % 2]!,
  rings: (x, y, w, h) => 'abc'[Math.min(2, ring(x, y, w, h))]!,
  rings2: (x, y, w, h) => 'aba'[Math.min(2, ring(x, y, w, h))]!,
  frame: (x, y, w, h) => (ring(x, y, w, h) ? ((x + y) % 2 ? 'b' : 'c') : 'a'),
  core: (x, y, w, h) => (ring(x, y, w, h) ? 'b' : (x + y) % 2 ? 'a' : 'c'),
  studs: (x, y) => (x % 2 && y % 2 ? 'b' : 'a'),
  cross: (x, y, w, h) => (Math.abs(x - (w - 1) / 2) < 1 || Math.abs(y - (h - 1) / 2) < 1 ? 'b' : 'a'),
  dots: (x, y) => ((x + 2 * y) % 5 === 0 ? 'b' : (x + 2 * y) % 5 === 2 ? 'c' : 'a'),
};
/** Which patterns each level may use, room by room; how many talismans; the colours; the wins of a player who picks at random. */
const ASK: Record<number, { rooms: string[][]; cards: number[]; kinds: number[]; wins: number; burn: [number, number]; sealed?: boolean }> = {
  1: { rooms: [['check', 'bars', 'rows', 'wide', 'studs']], cards: [6], kinds: [0, 1], wins: 1, burn: [-99, 0] },
  2: { rooms: [['check', 'bars', 'wide', 'bars3', 'studs'], ['rows', 'thick', 'check', 'studs', 'rows3']], cards: [10], kinds: [1, 2, 3], wins: 1, burn: [-99, 0] },
  3: { rooms: [['bars', 'bars3', 'wide', 'check'], ['rows', 'rows3', 'thick'], ['check', 'check3', 'rings', 'cross', 'studs']], cards: [10, 11, 12], kinds: [0, 1, 2, 3], wins: 0.6, burn: [6, 60] },
  4: { rooms: [['rings', 'rings2', 'frame', 'core'], ['rings', 'rings2', 'frame', 'core', 'check'], ['bars', 'bars3', 'wide', 'check', 'rows']], cards: [11, 12, 13], kinds: [0, 1, 2, 3, 4], wins: 0.35, burn: [15, 70], sealed: true },
  5: { rooms: [['rows', 'rows3', 'thick', 'check'], ['bars', 'bars3', 'wide', 'check3'], ['rows', 'check', 'studs', 'rows3'], ['rings', 'cross', 'dots', 'frame', 'core', 'check']], cards: [11, 12, 13], kinds: [0, 1, 2, 3, 4], wins: 0.2, burn: [20, 80] },
  6: { rooms: [['rings', 'frame', 'core', 'cross', 'dots'], ['check', 'check3', 'cross', 'rings', 'rows3', 'dots'], ['rows', 'rows3', 'thick', 'studs', 'bars', 'cross'], ['rings', 'check3', 'dots', 'bars3', 'studs', 'check']], cards: [11, 12, 13], kinds: [0, 1, 2, 3, 4], wins: 0.1, burn: [30, 90] },
};

export interface Idea { patterns: string[]; kinds: number[][]; tray: [number, number][] }
export function build(level: number, idea: Idea): LevelDef {
  const plan = PLANS[level]!;
  const box = (room: string) => {
    const at = plan.flatMap((row, y) => [...row].flatMap((c, x) => (c === room ? [[x, y] as const] : [])));
    const xs = at.map((p) => p[0]);
    const ys = at.map((p) => p[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1 };
  };
  const boxes = new Map([...new Set(plan.join('').replace(/[#.]/g, ''))].map((r) => [r, box(r)]));
  const tray = [...idea.tray].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return {
    id: level,
    rows: plan.map((row, y) => [...row].map((c, x) => {
      const b = boxes.get(c);
      if (!b) return c;
      const r = c.charCodeAt(0) - 65;
      return idea.kinds[r]!['abc'.indexOf(PATTERNS[idea.patterns[r]!]!(x - b.x, y - b.y, b.w, b.h))]!;
    }).join('')),
    tray: tray.map(([k, s]) => `${k}:${s}`).join(' '),
  };
}

export const rate = (b: Board, who: typeof random, n: number, seed: number): number => {
  const pick = seeded(seed);
  let won = 0;
  for (let i = 0; i < n; i++) won += Number(play(b, who, pick).won);
  return won / n;
};
const short = (def: LevelDef): number[] => {
  const n = [0, 0, 0, 0, 0];
  for (const c of def.rows.join('')) if (/\d/.test(c)) n[Number(c)]!++;
  for (const t of def.tray.split(' ')) n[Number(t[0])]! -= Number(t.slice(2));
  return n;
};

export function judge(def: LevelDef, plays: number, seed: number): { cost: number; note: string } {
  const ask = ASK[def.id]!;
  const need = short(def);
  const burn = need.reduce((a, n) => a + Math.max(0, n), 0);
  const b = new Board(def);
  let cost = 0;
  if (burn < ask.burn[0]) cost += (ask.burn[0] - burn) / 10;
  if (burn > ask.burn[1]) cost += (burn - ask.burn[1]) / 10;
  // Some colour that covers others must have next to no talisman of its own.
  if (ask.sealed && !need.some((n, k) => n >= 14 && !def.tray.split(' ').some((t) => t[0] === String(k) && Number(t.slice(2)) > 4))) cost += 1;
  const ratios = b.rooms.map((_, r) => {
    const s = spread(b, r);
    return s.best / Math.max(1, s.median);
  });
  if (def.id > 2) cost += ratios.reduce((a, r) => a + Math.max(0, 1.6 - r), 0) / ratios.length;
  const wins = rate(b, random, plays, seed);
  cost += Math.max(Math.abs(wins - ask.wins) * 4, 0.45 * Math.abs(Math.log((wins + 0.004) / (ask.wins + 0.004))));
  const dull = Math.max(rate(b, plain, plays, seed + 1), rate(b, plainBurner, Math.ceil(plays / 8), seed + 1));
  if (def.id > 2) cost += Math.max(0, dull - wins * 0.5) * 3;
  let a = 0;
  let c = 0;
  if (def.id > 2 && cost < 1.5) {
    a = rate(b, longest, plays, seed + 2);
    c = rate(b, burner, Math.max(6, Math.ceil(plays / 25)), seed + 3);
    cost += Math.max(0, 0.95 - c) * 2 + Math.max(0, a - (0.35 + wins * 0.5)) * 1.5;
  } else if (def.id > 2) cost += 2;
  return { cost, note: `random ${wins.toFixed(2)} long ${a.toFixed(2)} burner ${c.toFixed(2)} plain ${dull.toFixed(2)} burn ${burn} ratios ${ratios.map((r) => r.toFixed(1)).join('/')}` };
}

if (process.argv[1]?.endsWith('houses.ts')) {
  const [level, seconds, seed] = process.argv.slice(2, 5).map(Number) as [number, number, number];
  const ask = ASK[level]!;
  const pick = seeded(seed * 7919 + level);
  const one = <T>(list: readonly T[]): T => list[pick(list.length)]!;
  const kinds = (): number[] => {
    const list = [...ask.kinds].sort(() => pick(3) - 1);
    return [list[0]!, list[1]!, list[2 % list.length]!];
  };
  const fresh = (): Idea => ({
    patterns: ask.rooms.map((r) => one(r)),
    kinds: ask.rooms.map(kinds),
    tray: Array.from({ length: one(ask.cards) }, () => [one(ask.kinds), 3 + pick(6)]),
  });
  const change = (i: Idea): Idea => {
    const n: Idea = structuredClone(i);
    for (let k = 1 + pick(3); k > 0; k--) {
      const r = pick(ask.rooms.length);
      const t = pick(n.tray.length);
      const what = pick(12);
      if (what < 1) n.patterns[r] = one(ask.rooms[r]!);
      else if (what < 3) n.kinds[r] = kinds();
      else if (what < 9) n.tray[t]![1] = Math.min(9, Math.max(2, n.tray[t]![1] + one([-2, -1, 1, 2])));
      else if (what < 11) n.tray[t]![0] = one(ask.kinds);
      else if (n.tray.length < Math.max(...ask.cards)) n.tray.push([one(ask.kinds), 3 + pick(6)]);
      else if (n.tray.length > Math.min(...ask.cards)) n.tray.splice(t, 1);
    }
    return n;
  };
  const until = Date.now() + seconds * 1000;
  const say = (def: LevelDef, patterns: string[]): void => {
    const sure = judge(def, 400, 99);
    console.log(JSON.stringify({ cost: Number(sure.cost.toFixed(3)), note: sure.note, patterns, def }));
  };
  const text = (tray: Idea['tray']): string => [...tray].sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([k, s]) => `${k}:${s}`).join(' ');
  /** Climbs from one idea until nothing gets better for a while. */
  const climb = (idea: Idea, make: (i: Idea) => LevelDef, plays: number): { idea: Idea; cost: number } => {
    let cost = judge(make(idea), plays, 1).cost;
    for (let stale = 0; stale < 140 && Date.now() < until; stale++) {
      const other = change(idea);
      const c = judge(make(other), plays, 1).cost;
      if (c >= cost) continue;
      idea = other;
      cost = c;
      stale = 0;
    }
    return { idea, cost };
  };
  if (process.argv[5]) {
    const { rows, tray } = JSON.parse(readFileSync(process.argv[5], 'utf8')) as LevelDef;
    const start: Idea = { patterns: [], kinds: ask.rooms.map(kinds), tray: tray.split(' ').map((t) => t.split(':').map(Number) as [number, number]) };
    while (Date.now() < until) {
      const make = (i: Idea): LevelDef => ({ id: level, rows, tray: text(i.tray) });
      say(make(climb(start, make, 200).idea), []);
    }
  }
  while (Date.now() < until) {
    const { idea, cost } = climb(fresh(), (i) => build(level, i), 80);
    if (cost < 1.6) say(build(level, idea), idea.patterns);
  }
}
