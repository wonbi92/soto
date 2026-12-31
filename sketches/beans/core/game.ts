import { cos, mix, seeded, sin } from './rng';
import { SPECS, sideKey } from './specs';
import type { Aek, Bean, Effect, Event, Flight, Game, Luck, Slots } from './types';
import { COLS, DAWN, DEEP, FIRST, OFFERS, makeWave } from './wave';

/** The field is 7 wide; the beans leave from and end at the ridge of the house. */
export const FLOOR = DEEP + 0.9;
export const START = { x: COLS / 2, y: FLOOR - 0.15 } as const;
export const RATE = 120;
const DT = 1 / RATE;
export const SPEED = 13;
const GRAVITY = 7;
const FASTEST = 15;
/** Aim in tenths of a degree from straight up. */
export const WIDEST = 720;
const SPREAD = 150;
/** After this the beans just drop. */
const LONGEST = 11 * RATE;
/** A talisman wears the 액 of its own luck this much faster. */
export const MATCH = 4;
const STEP = { vine: 15, chain: 6 } as const;

export const radius = (hp: number): number => 0.25 + 0.23 * Math.min(1, Math.sqrt((hp - 1) / 75));
export const centre = (cell: number): [number, number] => [(cell % COLS) + 0.5, Math.floor(cell / COLS) + 0.5];

export function newGame(seed: number): Game {
  const wave = makeWave(seed);
  const grid: (Aek | null)[] = Array.from({ length: COLS * (DEEP + 1) }, () => null);
  let id = 0;
  wave.first.forEach((r, y) => r.forEach((c, x) => { if (c) grid[y * COLS + x] = { ...c, id: id++, got: {} }; }));
  const total = [...wave.first, ...wave.coming].flat().filter(Boolean).length;
  return {
    seed, phase: 'aim', throws: 0, grid, coming: wave.coming, offers: wave.offers, slots: [null, null, null, null],
    flight: null, tally: {}, picks: [], cleared: 0, total, reached: [],
  };
}

/** A copy that shares nothing. */
export const copy = (g: Game): Game => JSON.parse(JSON.stringify(g)) as Game;

export function throwBeans(g: Game, aim: number): void {
  if (g.phase !== 'aim') return;
  aim = Math.max(-WIDEST, Math.min(WIDEST, Math.round(aim)));
  const rnd = seeded(mix(g.seed, 1000 + g.throws));
  const queue: Flight['queue'] = [];
  for (const side of [0, 1] as const) {
    const key = sideKey(g.slots, side);
    const { count } = SPECS[key]!;
    const t = (g.tally[key] ??= { worn: 0, cleared: 0, throws: 0 });
    if (side === 0 || key !== sideKey(g.slots, 0)) t.throws++;
    for (let i = 0; i < count; i++) {
      const fan = count === 1 ? (side ? 40 : -40) : ((i + (side ? 0.75 : 0.25)) / count) * 2 * SPREAD - SPREAD;
      queue.push({ at: (count === 1 ? 2 : i) * 6 + side * 3, side, angle: aim + Math.round(fan) + rnd(31) - 15 });
    }
  }
  queue.sort((a, b) => a.at - b.at);
  g.flight = { tick: 0, aim, launched: 0, queue, beans: [], later: [], nextId: 0, worn: 0, cleared: 0 };
  g.phase = 'fly';
}

/** The first stretch of a throw, for the dotted guide. */
export function guide(aim: number, length: number, gap: number): [number, number][] {
  const a = Math.max(-WIDEST, Math.min(WIDEST, aim));
  let { x, y } = START as { x: number; y: number };
  const vx = sin(a) * SPEED;
  let vy = -cos(a) * SPEED;
  const dots: [number, number][] = [];
  for (let gone = 0, next = gap; gone < length; ) {
    vy += GRAVITY * DT;
    x += vx * DT;
    y += vy * DT;
    if (x < 0.1 || x > COLS - 0.1) break;
    gone += SPEED * DT;
    if (gone >= next) { dots.push([x, y]); next += gap; }
  }
  return dots;
}

/** Moves the flight on by one fixed step. */
export function tick(g: Game, out?: Event[]): void {
  const f = g.flight;
  if (!f) return;
  f.tick++;
  while (f.launched < f.queue.length && f.queue[f.launched]!.at <= f.tick) {
    const { side, angle } = f.queue[f.launched++]!;
    const spec = SPECS[sideKey(g.slots, side)]!;
    f.beans.push(bean(f, side, START.x, START.y, sin(angle) * SPEED, -cos(angle) * SPEED, {
      r: spec.r, power: spec.power, charges: spec.charges ?? 0, jumps: spec.jumps ?? 0, straight: spec.straight ?? false,
    }));
    out?.push({ e: 'throw', side, x: START.x, y: START.y });
  }
  if (f.later.length) {
    const due = f.later.filter((l) => l.at <= f.tick);
    if (due.length) {
      f.later = f.later.filter((l) => l.at > f.tick);
      for (const l of due) crawl(g, f, l, out);
    }
  }
  const tired = f.tick > LONGEST;
  for (let i = 0; i < f.beans.length; i++) move(g, f, f.beans[i]!, tired, out);
  if (f.beans.some((b) => b.r === 0)) f.beans = f.beans.filter((b) => b.r > 0);
  if (!f.beans.length && !f.later.length && f.launched === f.queue.length) land(g);
}

function bean(f: Flight, side: 0 | 1, x: number, y: number, vx: number, vy: number, more: Partial<Bean>): Bean {
  return { id: f.nextId++, side, x, y, vx, vy, r: 0.1, charges: 0, jumps: 0, power: 1, straight: false, splinter: false, inside: [], hits: 0, ...more };
}

function move(g: Game, f: Flight, b: Bean, tired: boolean, out?: Event[]): void {
  if (!b.r) return;
  const key = sideKey(g.slots, b.side);
  if (!b.straight || tired) b.vy += (tired ? 30 : GRAVITY) * DT;
  const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  if (v > FASTEST && !tired) { b.vx *= FASTEST / v; b.vy *= FASTEST / v; }
  b.x += b.vx * DT;
  b.y += b.vy * DT;
  if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
  if (b.x > COLS - b.r) { b.x = COLS - b.r; b.vx = -Math.abs(b.vx); }
  if (b.y < b.r) {
    b.y = b.r;
    b.vy = Math.abs(b.vy);
    if (key === '24' && b.charges > 0) {
      b.charges--;
      ring(g, f, b.side, b.x, 0.9, 2.1, 2, -1, 'top', out);
    }
  }
  if (b.y > FLOOR) {
    if (b.jumps > 0 && !tired) {
      b.jumps--;
      b.y = FLOOR;
      b.vy = -SPEED * 0.92;
      if (key === '34') b.charges = 1;
      out?.push({ e: 'fx', name: 'jump', side: b.side, x: b.x, y: b.y, to: [] });
    } else { b.r = 0; return; }
  }
  if (tired) return;

  const col = Math.floor(b.x);
  const line = Math.floor(b.y);
  for (let y = Math.max(0, line - 1); y <= line + 1 && y < DEEP; y++) {
    for (let x = Math.max(0, col - 1); x <= col + 1 && x < COLS; x++) {
      const cell = y * COLS + x;
      const a = g.grid[cell];
      if (!a) continue;
      const dx = b.x - x - 0.5;
      const dy = b.y - y - 0.5;
      const reach = b.r + radius(a.hp);
      const d2 = dx * dx + dy * dy;
      if (d2 >= reach * reach) {
        if (b.straight && b.inside.length) b.inside = b.inside.filter((id) => id !== a.id);
        continue;
      }
      if (b.straight) {
        if (b.inside.includes(a.id)) continue;
        b.inside.push(a.id);
      } else {
        const d = Math.sqrt(d2) || 1;
        const nx = d2 ? dx / d : 0;
        const ny = d2 ? dy / d : 1;
        const into = b.vx * nx + b.vy * ny;
        if (into >= 0) continue;
        b.vx -= 2 * into * nx;
        b.vy -= 2 * into * ny;
        b.x = x + 0.5 + nx * reach;
        b.y = y + 0.5 + ny * reach;
      }
      strike(g, f, b, cell, out);
      if (!b.r) return;
    }
  }
}

/** A bean meets a 액: it wears, and the talismans go off. */
function strike(g: Game, f: Flight, b: Bean, cell: number, out?: Event[]): void {
  const [cx, cy] = centre(cell);
  b.hits++;
  wear(g, f, cell, b.power, b.side, out);
  if (b.splinter) { b.r = 0; return; }
  if (b.charges <= 0) return;
  const effect = SPECS[sideKey(g.slots, b.side)]!.effect;
  const show = (name: Effect, to: [number, number][] = [], r?: number) => out?.push({ e: 'fx', name, side: b.side, x: cx, y: cy, to, ...(r ? { r } : {}) });
  const all = (cells: number[], amount: number) => cells.forEach((c) => wear(g, f, c, amount, b.side, out));
  const col = cell % COLS;
  const line = Math.floor(cell / COLS);
  switch (effect) {
    case 'spark': {
      const cells = around(cell, true).filter((c) => g.grid[c]);
      if (!cells.length) return;
      show('spark', cells.map(centre));
      all(cells, 1);
      break;
    }
    case 'split': {
      const turn = 0.45;
      const { vx, vy } = b;
      b.vx = vx - vy * turn; b.vy = vy + vx * turn;
      f.beans.push(bean(f, b.side, b.x, b.y, vx + vy * turn, vy - vx * turn, { charges: b.charges - 1 }));
      show('split');
      break;
    }
    case 'ring':
      ring(g, f, b.side, cx, cy, 1.45, 1, cell, 'ring', out);
      break;
    case 'home': {
      // On to the one nearest the house.
      let best = -1;
      let near = Infinity;
      for (let c = g.grid.length - 1; c >= 0; c--) {
        if (!g.grid[c] || c === cell) continue;
        const [x, y] = centre(c);
        const far = Math.abs(x - b.x) + Math.abs(y - b.y) - Math.floor(c / COLS) * 3 + ((c * 7 + b.id * 3) % 5) * 0.8;
        if (far < near) { near = far; best = c; }
      }
      if (best < 0) return;
      const [x, y] = centre(best);
      const d = Math.sqrt((x - b.x) ** 2 + (y - b.y) ** 2) || 1;
      b.vx = ((x - b.x) / d) * SPEED;
      b.vy = ((y - b.y) / d) * SPEED;
      show('home', [[x, y]]);
      break;
    }
    case 'burst': {
      for (let i = 0; i < 12; i++) {
        const a = 300 * i;
        f.beans.push(bean(f, b.side, cx, cy, sin(a) * 9, -cos(a) * 9, { r: 0.07, splinter: true, inside: [] }));
      }
      show('burst');
      b.r = 0;
      break;
    }
    case 'cross': {
      show('cross');
      for (let x = 0; x < COLS; x++) if (x !== col) wear(g, f, line * COLS + x, 2, b.side, out);
      for (let y = 0; y < DEEP; y++) if (y !== line) wear(g, f, y * COLS + col, 1, b.side, out);
      break;
    }
    case 'bolt': {
      show('bolt');
      for (let y = 0; y < DEEP; y++) wear(g, f, y * COLS + col, 3, b.side, out);
      break;
    }
    case 'grow':
      b.r = Math.min(0.34, b.r + 0.04);
      b.power = Math.min(3, 1 + Math.floor(b.hits / 2));
      show('grow', [], b.r);
      break;
    case 'vine':
    case 'chain':
      f.later.push({ at: f.tick + STEP[effect], side: b.side, what: effect, from: cell, left: effect === 'vine' ? 9 : 5, seen: [cell] });
      break;
    default:
      return;
  }
  b.charges--;
}

function around(cell: number, diagonal = false): number[] {
  const col = cell % COLS;
  const line = Math.floor(cell / COLS);
  const cells: number[] = [];
  for (let y = line - 1; y <= line + 1; y++) {
    for (let x = col - 1; x <= col + 1; x++) {
      if (x < 0 || y < 0 || x >= COLS || y >= DEEP || (x === col && y === line)) continue;
      if (!diagonal || (x !== col && y !== line)) cells.push(y * COLS + x);
    }
  }
  return cells;
}

function ring(g: Game, f: Flight, side: 0 | 1, x: number, y: number, r: number, amount: number, except: number, name: Effect, out?: Event[]): void {
  out?.push({ e: 'fx', name, side, x, y, to: [], r });
  for (let c = 0; c < COLS * DEEP; c++) {
    if (c === except || !g.grid[c]) continue;
    const [cx, cy] = centre(c);
    if ((cx - x) ** 2 + (cy - y) ** 2 <= r * r) wear(g, f, c, amount, side, out);
  }
}

/** A vine grows to a neighbour, slowly; a chain of stars leaps further, at once. */
function crawl(g: Game, f: Flight, l: Flight['later'][number], out?: Event[]): void {
  const [x, y] = centre(l.from);
  let best = -1;
  let score = -Infinity;
  for (let c = 0; c < COLS * DEEP; c++) {
    const a = g.grid[c];
    if (!a || c === l.from || (l.what === 'chain' && l.seen.includes(c))) continue;
    const [cx, cy] = centre(c);
    const d2 = (cx - x) ** 2 + (cy - y) ** 2;
    if (d2 > (l.what === 'vine' ? 1.1 : 9.1)) continue;
    const s = l.what === 'vine' ? a.hp - (l.seen.includes(c) ? 3 : 0) : ((c * 5 + l.from * 3) % 7) - d2 * 0.5;
    if (s > score) { score = s; best = c; }
  }
  if (best < 0) return;
  out?.push({ e: 'fx', name: l.what, side: l.side, x, y, to: [centre(best)] });
  wear(g, f, best, 1, l.side, out);
  if (l.left > 1) f.later.push({ ...l, at: f.tick + STEP[l.what], from: best, left: l.left - 1, seen: [...l.seen, best] });
}

function wear(g: Game, f: Flight, cell: number, amount: number, side: 0 | 1, out?: Event[]): void {
  const a = g.grid[cell];
  if (!a) return;
  const key = sideKey(g.slots, side);
  const strong = key.includes(String(a.luck));
  const n = Math.min(a.hp, strong ? amount * MATCH : amount);
  a.hp -= n;
  a.got[key] = (a.got[key] ?? 0) + n;
  const t = g.tally[key]!;
  t.worn += n;
  f.worn += n;
  if (a.hp <= 0) {
    g.grid[cell] = null;
    t.cleared++;
    f.cleared++;
    g.cleared++;
  }
  out?.push({ e: 'hit', cell, id: a.id, luck: a.luck, side, strong, left: a.hp, hp: n });
}

/** The throw is over: everything sinks one row, the next row comes. */
function land(g: Game): void {
  g.flight = null;
  g.throws++;
  const id = 100 + g.throws * COLS;
  const next = g.coming.shift();
  g.grid = [
    ...Array.from({ length: COLS }, (_, x): Aek | null => (next?.[x] ? { ...next[x], id: id + x, got: {} } : null)),
    ...g.grid.slice(0, COLS * DEEP),
  ];
  g.reached = g.grid.slice(COLS * DEEP).flatMap((a, x) => (a ? [x] : []));
  if (g.reached.length) g.phase = 'lost';
  else if (g.throws >= DAWN || (!g.coming.length && g.grid.every((a) => !a))) g.phase = 'won';
  else g.phase = OFFERS.includes(g.throws) ? 'offer' : 'aim';
}

export const offer = (g: Game): Luck[] | null => (g.phase === 'offer' ? g.offers[OFFERS.indexOf(g.throws)]! : null);

/** Takes one talisman; what hangs on the house may be put in any order around it. False if that is not possible. */
export function pick(g: Game, luck: Luck, slots: Slots): boolean {
  if (!offer(g)?.includes(luck) || slots.length !== 4) return false;
  const had = [...g.slots, luck].filter((k): k is Luck => k !== null);
  const now = slots.filter((k): k is Luck => k !== null);
  if (now.length !== Math.min(4, had.length)) return false;
  for (const k of now) {
    const i = had.indexOf(k);
    if (i < 0) return false;
    had.splice(i, 1);
  }
  // The new one has to be hung up: four old ones may not stay as they are.
  if (now.length === 4 && g.slots.every((k) => k !== null) && had[0] === luck && !g.slots.includes(luck)) return false;
  g.slots = [...slots];
  g.picks.push({ after: g.throws, luck, slots: [...slots] });
  g.phase = 'aim';
  return true;
}

/** Throws and waits for the end, for bots and tests. Returns the steps it took. */
export function play(g: Game, aim: number, out?: Event[]): number {
  throwBeans(g, aim);
  let n = 0;
  while (g.phase === 'fly') { tick(g, out); n++; }
  return n;
}
export { COLS, DAWN, DEEP, FIRST, OFFERS };
