import { FLOOR, START, centre, guide, radius } from '../core/game';
import { sideKey } from '../core/specs';
import type { Effect, Event, Game, Luck } from '../core/types';
import { COLS, DEEP } from '../core/wave';
import { COLOURS, GLYPHS } from './art';

interface View { x: number; y: number; r: number; hp: number; luck: Luck; flash: number; spin: number; ghost: boolean }
interface Fx { name: Effect | 'puff' | 'gone' | 'mote' | 'glint'; x: number; y: number; to: [number, number][]; r: number; a: string; b: string; age: number; life: number; n: number }
const HOW_LONG: Partial<Record<Effect, number>> = { spark: 0.28, split: 0.2, ring: 0.36, home: 0.4, chain: 0.9, burst: 0.4, cross: 0.4, vine: 1.3, bolt: 0.42, top: 0.7, grow: 0.25, jump: 0.35 };
const TAU = Math.PI * 2;
const SPRITE = 160;
/** Rings on a 액: how thick it still is, seen and not counted. */
const layers = (hp: number): number => (hp <= 1 ? 1 : hp <= 8 ? 2 : hp <= 25 ? 3 : hp <= 55 ? 4 : 5);

export class Sky {
  readonly canvas = document.createElement('canvas');
  private readonly c = this.canvas.getContext('2d')!;
  private readonly views = new Map<number, View>();
  private fx: Fx[] = [];
  private readonly trails = new Map<number, number[]>();
  private readonly sprites = new Map<string, HTMLCanvasElement>();
  private readonly glyphs = GLYPHS.map((d) => new Path2D(d));
  private cell = 50;
  private left = 0;
  private top = 0;
  private w = 0;
  private h = 0;
  private time = 0;
  private shake = 0;
  private flash = 0;
  /** Which columns are lit red: where the 액 got in. */
  bad: number[] = [];

  size(w: number, h: number, cell: number, left: number, top: number): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    Object.assign(this, { w, h, cell, left, top });
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.sprites.clear();
  }
  /** Where a point of the screen lies on the field. */
  at = (px: number, py: number): [number, number] => [(px - this.left) / this.cell, (py - this.top) / this.cell];

  reset(): void { this.views.clear(); this.fx = []; this.trails.clear(); this.bad = []; }

  take(g: Game, events: Event[]): void {
    for (const e of events) {
      if (e.e === 'hit') {
        const v = this.views.get(e.id);
        if (v) { v.flash = 1; v.hp = e.left; }
        const [x, y] = centre(e.cell);
        const colour = COLOURS[e.luck]!;
        if (e.left <= 0) {
          this.views.delete(e.id);
          this.add('gone', x, y, colour, colour, 0.45, v?.r ?? 0.4);
          this.add('mote', x, y, colour, '#ffe2a0', 0.9 + (e.id % 5) * 0.08, 0, e.id);
        } else if (this.fx.length < 160) this.add(e.strong ? 'glint' : 'puff', x, y, colour, '#fff3c8', 0.3, v?.r ?? 0.4, e.id + e.left);
      } else if (e.e === 'fx') {
        const [a, b] = this.pair(g, e.side);
        if (e.name === 'top') this.shake = 0.5;
        if (e.name === 'bolt') { this.shake = Math.max(this.shake, 0.35); this.flash = Math.max(this.flash, 0.16); }
        this.fx.push({ name: e.name, x: e.x, y: e.y, to: e.to, r: e.r ?? 0, a, b, age: 0, life: HOW_LONG[e.name]!, n: Math.round(this.time * 60) });
      }
    }
  }
  private add(name: Fx['name'], x: number, y: number, a: string, b: string, life: number, r = 0, n = 0): void {
    this.fx.push({ name, x, y, to: [], r, a, b, age: 0, life, n });
  }
  private pair(g: Game, side: 0 | 1): [string, string] {
    const key = sideKey(g.slots, side);
    return [COLOURS[Number(key[0])] ?? '#e8c9a0', COLOURS[Number(key[1] ?? key[0])] ?? '#e8c9a0'];
  }
  jolt(n: number): void { this.shake = Math.max(this.shake, n); }

  /** One picture of a 액: a smudge of smoke with as many rings as it is thick. */
  private sprite(luck: Luck, level: number): HTMLCanvasElement {
    const key = `${luck}${level}`;
    const old = this.sprites.get(key);
    if (old) return old;
    const el = document.createElement('canvas');
    el.width = el.height = SPRITE;
    const c = el.getContext('2d')!;
    c.translate(SPRITE / 2, SPRITE / 2);
    const R = SPRITE * 0.36; // the edge the beans bounce off
    const colour = COLOURS[luck]!;
    const glow = c.createRadialGradient(0, 0, R * 0.6, 0, 0, R * 1.35);
    glow.addColorStop(0, `${colour}66`);
    glow.addColorStop(1, `${colour}00`);
    c.fillStyle = glow;
    c.fillRect(-SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);
    // Billows round the edge.
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + luck;
      const r = R * (0.36 + 0.09 * Math.sin(i * 2.7 + luck));
      const [x, y] = [Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.7];
      const g = c.createRadialGradient(x, y, r * 0.2, x, y, r);
      g.addColorStop(0, mixed(colour, 0.2 + level * 0.015));
      g.addColorStop(0.78, mixed(colour, 0.36));
      g.addColorStop(1, `${colour}00`);
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
    // Two wisps that curl away.
    c.lineCap = 'round';
    for (const [k, turn] of [[1, 0.2], [-1, 0.9]] as const) {
      const wisp = c.createLinearGradient(0, -R * 0.6, 0, -R * 1.36);
      wisp.addColorStop(0, mixed(colour, 0.62));
      wisp.addColorStop(1, `${colour}00`);
      c.strokeStyle = wisp;
      c.lineWidth = 11 - level;
      c.beginPath();
      c.moveTo(k * R * (0.25 + turn * 0.3), -R * 0.7);
      c.bezierCurveTo(k * R * (0.9 + turn * 0.2), -R * 0.95, k * R * 0.05, -R * 1.1, k * R * (0.42 + turn * 0.3), -R * 1.34);
      c.stroke();
    }
    const body = c.createRadialGradient(-R * 0.2, -R * 0.25, R * 0.1, 0, 0, R * 0.92);
    body.addColorStop(0, mixed(colour, level > 1 ? 0.24 : 0.4));
    body.addColorStop(1, mixed(colour, level > 3 ? 0.12 : 0.22));
    c.fillStyle = body;
    c.beginPath();
    c.arc(0, 0, R * 0.86, 0, TAU);
    c.fill();
    c.strokeStyle = colour;
    c.lineCap = 'round';
    for (let k = 0; k < level; k++) {
      const r = R * (0.94 - k * 0.135);
      c.globalAlpha = k ? 0.85 - k * 0.08 : 0.62;
      c.lineWidth = k ? 3.2 : 4.5;
      c.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * TAU * (k ? 0.86 : 0.8) + k * 1.9 + luck;
        const q = r * (1 + 0.045 * Math.sin(a * 5 + k * 2 + luck));
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
    this.sprites.set(key, el);
    return el;
  }

  /** `dt` in seconds of the watcher's time. */
  draw(g: Game, dt: number, aim: number | null): void {
    const { c, cell } = this;
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 1.6);
    this.flash = Math.max(0, this.flash - dt * 0.8);
    c.clearRect(0, 0, this.w, this.h);
    if (this.flash) { c.fillStyle = `rgb(255 226 150 / ${this.flash})`; c.fillRect(0, 0, this.w, this.h); }
    c.save();
    const s = this.shake * 7;
    c.translate(this.left + Math.sin(this.time * 71) * s, this.top + Math.cos(this.time * 57) * s);
    c.scale(cell, cell);

    for (const x of this.bad) {
      const shine = c.createLinearGradient(0, 0, 0, FLOOR);
      shine.addColorStop(0, '#ff5a4a00');
      shine.addColorStop(1, '#ff5a4a88');
      c.fillStyle = shine;
      c.fillRect(x, 0, 1, FLOOR);
    }
    this.targets(g, dt);
    this.effects(dt, true);
    if (aim !== null) {
      guide(aim, 3.1, 0.31).forEach(([x, y], i) => {
        c.globalAlpha = 1 - i * 0.085;
        c.fillStyle = '#ffe9b8';
        c.beginPath();
        c.arc(x, y, 0.075 - i * 0.004, 0, TAU);
        c.fill();
      });
      c.globalAlpha = 1;
    }
    this.beans(g);
    this.effects(dt, false);
    this.bowl(g, aim);
    c.restore();
  }

  private targets(g: Game, dt: number): void {
    const { c } = this;
    const seen = new Set<number>();
    const show = (id: number, luck: Luck, hp: number, x: number, y: number, ghost: boolean) => {
      seen.add(id);
      let v = this.views.get(id);
      if (!v) this.views.set(id, (v = { x, y: ghost ? y - 0.4 : y, r: radius(hp), hp, luck, flash: 0, spin: id * 1.7, ghost }));
      v.y += (y - v.y) * Math.min(1, dt * 7);
      v.r += (radius(hp) - v.r) * Math.min(1, dt * 12);
      v.flash = Math.max(0, v.flash - dt * 7);
      v.hp = hp;
      v.ghost = ghost;
      const breath = 1 + 0.025 * Math.sin(this.time * 1.9 + id) + v.flash * 0.12;
      const size = (v.r / 0.36) * breath; // the sprite's edge is at 0.36 of its width
      c.save();
      c.translate(v.x, v.y);
      c.globalAlpha = ghost ? 0.4 : 1;
      c.rotate(Math.sin(this.time * 0.5 + v.spin) * 0.35);
      c.drawImage(this.sprite(luck, layers(hp)), -size / 2, -size / 2, size, size);
      c.restore();
      const k = v.r * 0.036 * breath;
      c.save();
      c.translate(v.x, v.y);
      c.scale(k, k);
      c.translate(-12, -12);
      c.globalAlpha = ghost ? 0.4 : 1;
      c.fillStyle = v.flash > 0.4 ? '#fff' : COLOURS[luck]!;
      c.fill(this.glyphs[luck]!, 'evenodd');
      c.restore();
      if (v.flash > 0.05) {
        c.globalAlpha = v.flash * 0.45;
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(v.x, v.y, v.r, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
      }
    };
    const next = g.phase === 'won' || g.phase === 'lost' ? undefined : g.coming[0];
    next?.forEach((t, x) => { if (t) show(100 + (g.throws + 1) * COLS + x, t.luck, t.hp, x + 0.5, -0.5, true); });
    g.grid.forEach((t, i) => { if (t) { const [x, y] = centre(i); show(t.id, t.luck, t.hp, x, y, false); } });
    for (const id of this.views.keys()) if (!seen.has(id)) this.views.delete(id);
  }

  private beans(g: Game): void {
    const { c } = this;
    const list = g.flight?.beans ?? [];
    const alive = new Set<number>();
    for (const b of list) {
      alive.add(b.id);
      const [a, rim] = this.pair(g, b.side);
      let t = this.trails.get(b.id);
      if (!t) this.trails.set(b.id, (t = []));
      t.push(b.x, b.y);
      const long = b.straight ? 24 : b.splinter ? 8 : 14;
      if (t.length > long) t.splice(0, t.length - long);
      c.strokeStyle = b.splinter ? rim : a;
      c.lineWidth = b.r * (b.straight ? 1.7 : 1.2);
      c.globalAlpha = 0.45;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      for (let i = 0; i < t.length; i += 2) c[i ? 'lineTo' : 'moveTo'](t[i]!, t[i + 1]!);
      c.stroke();
      c.globalAlpha = 1;
    }
    for (const b of list) {
      const [a, rim] = this.pair(g, b.side);
      if (b.splinter) { c.fillStyle = a; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); continue; }
      const key = sideKey(g.slots, b.side);
      c.fillStyle = rim;
      c.beginPath();
      c.arc(b.x, b.y, b.r * 1.25, 0, TAU);
      c.fill();
      c.save();
      c.translate(b.x, b.y);
      c.rotate(Math.atan2(b.vy, b.vx));
      c.fillStyle = key ? a : '#c2473a';
      if (key === '02') { // a folded letter
        c.beginPath(); c.moveTo(0.24, 0); c.lineTo(-0.18, 0.17); c.lineTo(-0.08, 0); c.lineTo(-0.18, -0.17); c.fill();
      } else {
        c.beginPath();
        c.ellipse(0, 0, b.r * 1.1, b.r * 0.85, 0, 0, TAU);
        c.fill();
      }
      c.fillStyle = '#fff8';
      c.beginPath();
      c.arc(-b.r * 0.25, -b.r * 0.3, b.r * 0.25, 0, TAU);
      c.fill();
      c.restore();
    }
    for (const id of this.trails.keys()) if (!alive.has(id)) this.trails.delete(id);
  }

  /** The gourd bowl on the ridge, tilted the way the beans will go. */
  private bowl(g: Game, aim: number | null): void {
    if (g.phase !== 'aim' && g.phase !== 'fly') return;
    const { c } = this;
    c.save();
    c.translate(START.x, FLOOR + 0.02);
    c.rotate((((aim ?? g.flight?.aim ?? 0) / 10) * Math.PI) / 180 / 1.6);
    if (g.phase === 'aim') {
      const cols = [0, 1].flatMap((s) => this.pair(g, s as 0 | 1));
      for (let i = 0; i < 9; i++) {
        c.fillStyle = i % 3 === 0 ? '#c2473a' : cols[i % 4]!;
        c.beginPath();
        c.arc(-0.32 + i * 0.08, -0.16 - 0.09 * Math.sin((i / 8) * Math.PI) - (i % 2) * 0.05, 0.085, 0, TAU);
        c.fill();
      }
    }
    c.fillStyle = '#d9a75e';
    c.beginPath();
    c.ellipse(0, -0.13, 0.5, 0.36, 0, 0, Math.PI);
    c.fill();
    c.strokeStyle = '#8d6330';
    c.lineWidth = 0.05;
    c.stroke();
    c.restore();
  }

  private effects(dt: number, under: boolean): void {
    const { c } = this;
    const isUnder = (f: Fx) => f.name === 'cross' || f.name === 'vine';
    for (const f of this.fx) {
      if (isUnder(f) !== under) continue;
      f.age += dt;
      const t = Math.min(1, f.age / f.life);
      const out = 1 - t;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.globalAlpha = out;
      c.strokeStyle = f.a;
      c.fillStyle = f.a;
      switch (f.name) {
        case 'puff':
        case 'glint':
          for (let i = 0; i < (f.name === 'glint' ? 6 : 3); i++) {
            const a = f.n * 1.3 + i * (f.name === 'glint' ? TAU / 6 : 2.1);
            const d = f.r + t * (f.name === 'glint' ? 0.4 : 0.25);
            const [cx, cy] = [Math.cos(a), Math.sin(a)];
            if (f.name === 'glint') {
              c.strokeStyle = i % 2 ? f.a : f.b;
              c.lineWidth = 0.06;
              line(c, [f.x + cx * d * 0.75, f.y + cy * d * 0.75], [f.x + cx * d, f.y + cy * d]);
            } else dot(c, f.x + cx * d, f.y + cy * d, 0.06 * out);
          }
          break;
        case 'gone':
          c.lineWidth = 0.09 * out;
          circle(c, f.x, f.y, f.r + t * 0.4);
          for (let i = 0; i < 7; i++) dot(c, f.x + Math.cos(i * 0.9 + f.n) * (0.2 + t * 0.7), f.y + Math.sin(i * 0.9 + f.n) * (0.2 + t * 0.7) - t * 0.2, 0.11 * out);
          break;
        case 'mote': { // what is cleared comes home as light
          const e = t * t;
          c.globalAlpha = t > 0.92 ? out * 12 : 1;
          c.fillStyle = f.b;
          dot(c, f.x + (COLS / 2 - f.x) * e + Math.sin(t * 5 + f.n) * 0.4 * out, f.y - Math.sin(t * Math.PI) * 0.7 + (FLOOR + 2 - f.y) * e, 0.08);
          break;
        }
        case 'spark':
          c.lineWidth = 0.08;
          for (const [x, y] of f.to) bolt(c, f.x, f.y, x, y, 0.13, f.n);
          break;
        case 'home':
          c.lineWidth = 0.06;
          c.setLineDash([0.12, 0.16]);
          for (const [x, y] of f.to) line(c, [f.x, f.y], [x, y]);
          c.setLineDash([]);
          c.fillStyle = f.b;
          for (let i = 0; i < 4; i++) dot(c, f.x + Math.cos(i * 1.6 + f.n) * (0.2 + t * 0.45), f.y + Math.sin(i * 1.6 + f.n) * (0.2 + t * 0.45) + t * t * 0.3, 0.09);
          break;
        case 'chain':
          c.lineWidth = 0.05;
          c.strokeStyle = '#eafff0';
          for (const [x, y] of f.to) { line(c, [f.x, f.y], [x, y]); c.fillStyle = f.b; star(c, x, y, 0.34 * (0.6 + out * 0.4)); }
          c.fillStyle = f.a;
          star(c, f.x, f.y, 0.26);
          break;
        case 'vine':
          c.globalAlpha = Math.min(1, out * 2);
          c.strokeStyle = f.a;
          c.lineWidth = 0.13;
          for (const [x, y] of f.to) {
            const grow = Math.min(1, t * 8);
            const [mx, my] = [(f.x + x) / 2 + (y - f.y) * 0.3, (f.y + y) / 2 - (x - f.x) * 0.3];
            c.beginPath();
            c.moveTo(f.x, f.y);
            for (let i = 1; i <= 8; i++) {
              const q = (i / 8) * grow;
              c.lineTo((1 - q) ** 2 * f.x + 2 * q * (1 - q) * mx + q * q * x, (1 - q) ** 2 * f.y + 2 * q * (1 - q) * my + q * q * y);
            }
            c.stroke();
            c.fillStyle = f.b;
            c.beginPath();
            c.ellipse(mx, my, 0.17 * grow, 0.08 * grow, f.n, 0, TAU);
            c.fill();
          }
          break;
        case 'ring':
        case 'top':
          c.strokeStyle = f.name === 'top' ? f.a : f.b;
          c.lineWidth = 0.16 * out + 0.03;
          circle(c, f.x, f.y, f.r * (1 - out * out));
          c.strokeStyle = f.name === 'top' ? f.b : f.a;
          c.lineWidth = 0.05;
          circle(c, f.x, f.y, f.r * (1 - out * out) * 0.72);
          c.globalAlpha = out * 0.16;
          c.fillStyle = f.b;
          dot(c, f.x, f.y, f.r * (1 - out * out));
          if (f.name === 'top') {
            c.globalAlpha = out;
            for (let i = 0; i < 16; i++) {
              c.fillStyle = [f.a, f.b, '#ffe08a'][i % 3]!;
              dot(c, f.x + Math.sin(i * 2.4) * (0.4 + (i % 5) * 0.4) * (0.4 + t), f.y + t * (1 + (i % 4) * 0.7) - 0.4, 0.075);
            }
          }
          break;
        case 'burst':
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * TAU;
            c.strokeStyle = i % 2 ? f.a : f.b;
            c.lineWidth = 0.07;
            line(c, [f.x + Math.cos(a) * t * 0.7, f.y + Math.sin(a) * t * 0.7], [f.x + Math.cos(a) * (0.35 + t * 0.9), f.y + Math.sin(a) * (0.35 + t * 0.9)]);
          }
          break;
        case 'cross':
          for (const [w, colour] of [[0.62, `${f.a}66`], [0.22, '#fff6d8']] as const) {
            c.strokeStyle = colour;
            c.lineWidth = w * out;
            line(c, [0, f.y], [COLS, f.y]);
            c.lineWidth = w * out * 0.55;
            c.strokeStyle = w > 0.5 ? `${f.b}66` : colour;
            line(c, [f.x, 0], [f.x, DEEP]);
          }
          break;
        case 'bolt':
          c.strokeStyle = `${f.a}77`;
          c.lineWidth = 0.42 * out;
          bolt(c, f.x, -0.6, f.x, DEEP, 0.2, f.n);
          c.strokeStyle = '#fff3c0';
          c.lineWidth = 0.13 * out;
          bolt(c, f.x, -0.6, f.x, DEEP, 0.2, f.n);
          c.fillStyle = f.a;
          for (let i = 0; i < 8; i++) dot(c, f.x + Math.sin(i * 2.1 + f.n) * 0.42, ((i * 0.8 + t * 2.2) % DEEP), 0.1);
          break;
        case 'grow':
          c.strokeStyle = f.b;
          c.lineWidth = 0.05;
          circle(c, f.x, f.y, f.r + 0.15 + t * 0.3);
          break;
        case 'jump':
          c.lineWidth = 0.06;
          c.beginPath();
          c.ellipse(f.x, FLOOR + 0.05, 0.15 + t * 0.45, 0.05 + t * 0.12, 0, 0, TAU);
          c.stroke();
          break;
        case 'split':
          dot(c, f.x, f.y, 0.3 * out);
          break;
      }
    }
    c.globalAlpha = 1;
    this.fx = this.fx.filter((f) => f.age < f.life);
  }
}

function mixed(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const night = [20, 17, 40];
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * k + night[i]! * (1 - k))).join(' ')})`;
}
function dot(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  if (r <= 0) return;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
function circle(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, Math.max(0.01, r), 0, TAU);
  c.stroke();
}
function line(c: CanvasRenderingContext2D, a: [number, number], b: [number, number]): void {
  c.beginPath();
  c.moveTo(a[0], a[1]);
  c.lineTo(b[0], b[1]);
  c.stroke();
}
function bolt(c: CanvasRenderingContext2D, x: number, y: number, x2: number, y2: number, wide: number, n: number): void {
  const steps = Math.max(3, Math.round(Math.abs(y2 - y) + Math.abs(x2 - x)) * 2);
  c.beginPath();
  c.moveTo(x, y);
  for (let i = 1; i < steps; i++) c.lineTo(x + ((x2 - x) * i) / steps + Math.sin(i * 12.9 + n) * wide, y + ((y2 - y) * i) / steps);
  c.lineTo(x2, y2);
  c.stroke();
}
function star(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - Math.PI / 2;
    const q = i % 2 ? r * 0.42 : r;
    c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.fill();
}
