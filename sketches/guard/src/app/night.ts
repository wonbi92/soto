import { OWN, pairKey, pairName, type Kind, type NightEvent, type NightReport, type Wisp } from '../core';
import { COLOURS, GLYPHS } from './art';
import { S } from './strings';

/** Where things are on the canvas, in CSS pixels. */
export interface Field {
  width: number;
  height: number;
  /** Middles of the nine places. */
  places: { x: number; y: number }[];
  row: number;
}
export interface NightHooks {
  hit(e: Extract<NightEvent, { type: 'hit' }>): void;
  burst(e: Extract<NightEvent, { type: 'burst' }>): void;
  leak(e: Extract<NightEvent, { type: 'leak' }>): void;
}
interface Spark {
  x: number; y: number; vx: number; vy: number; g: number;
  size: number; colour: string; life: number; age: number;
  look: 'dot' | 'petal' | 'star' | 'puff';
}
interface Stroke { path: [number, number][]; colour: string; width: number; life: number; age: number }
interface Glow { x: number; y: number; r: number; colours: string[]; life: number; age: number; ring: boolean }
interface Word { text: string; sub: string; x: number; y: number; size: number; colours: string[]; life: number; age: number }

const BEAT = 1.15;
const FALL = 0.36;
const glyphs = GLYPHS.map((d) => new Path2D(d));
const out = (t: number): number => 1 - (1 - t) ** 3;
const spread = (n: number): number => (Math.random() - 0.5) * n;

/** Plays a night report on a canvas over the house. */
export class NightView {
  speed = 1;
  private readonly ctx: CanvasRenderingContext2D;
  private field: Field = { width: 0, height: 0, places: [], row: 0 };
  private sparks: Spark[] = [];
  private strokes: Stroke[] = [];
  private glows: Glow[] = [];
  private words: Word[] = [];
  private frame = 0;
  private wisps: readonly Wisp[] = [];
  private hp: number[] = [];
  private flinch: number[] = [];
  private side: number[] = [];
  private starts: number[] = [];
  private queue: { at: number; run: () => void }[] = [];
  private clock = 0;
  private last = 0;
  private end = Infinity;
  private done: (() => void) | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  resize(field: Field): void {
    this.field = field;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(field.width * ratio);
    this.canvas.height = Math.round(field.height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  play(report: NightReport, wisps: readonly Wisp[], hooks: NightHooks): Promise<void> {
    this.wisps = wisps;
    this.hp = wisps.map((w) => w.hp);
    this.flinch = wisps.map(() => 0);
    // Those that come together go down side by side, to the left and right of the paper.
    this.side = wisps.map((w, i) => {
      const n = wisps.slice(0, i).filter((o) => o.at === w.at && o.lane === w.lane).length;
      return [-0.62, 0.62, 0, -0.3, 0.3][n % 5]!;
    });
    this.queue = [];
    this.starts = [];
    let t = 0.2;
    for (const beat of report.beats) {
      this.starts.push(t);
      const at = t;
      let n = 0;
      let burst = 0;
      for (const e of beat) {
        const when = e.type === 'leak' ? at + FALL : e.type === 'hit' ? at + FALL + 0.05 + 0.035 * n++ : at + FALL + 0.32 + 0.2 * burst++;
        this.queue.push({ at: when, run: () => this.act(e, hooks) });
      }
      t += BEAT + Math.max(0, burst - 1) * 0.2;
    }
    this.queue.sort((a, b) => a.at - b.at);
    this.end = t + 0.2;
    this.clock = 0;
    this.speed = 1;
    this.wake();
    return new Promise((resolve) => (this.done = resolve));
  }

  /** The reach of both talismans lights up, by day, when a pair is made. */
  showPair(kinds: readonly Kind[], cells: readonly number[], x: number, y: number): void {
    for (const c of cells) this.sweepCell(kinds, c, x, y, 0.6);
    this.wake();
  }
  stamp(place: number, kind: Kind): void {
    const p = this.field.places[place]!;
    this.puff(p.x, p.y, COLOURS[kind], 10, 90);
    this.wake();
  }

  private wake(): void {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.clock += dt * this.speed;
    while (this.queue.length && this.queue[0]!.at <= this.clock) this.queue.shift()!.run();
    this.draw(dt * Math.sqrt(this.speed));
    const over = this.done && this.clock >= this.end;
    if (over) {
      const { done } = this;
      this.done = null;
      this.wisps = [];
      done!();
    }
    const busy = this.done || this.sparks.length || this.strokes.length || this.glows.length || this.words.length;
    this.frame = busy ? requestAnimationFrame(this.tick) : 0;
    if (!busy) this.ctx.clearRect(0, 0, this.field.width, this.field.height);
  };

  private spot(i: number): { x: number; y: number; seen: number } | null {
    const w = this.wisps[i]!;
    const start = this.starts[w.at];
    if (start === undefined || this.clock < start) return null;
    let beat = w.at;
    while (this.starts[beat + 1] !== undefined && this.clock >= this.starts[beat + 1]!) beat++;
    const row = beat - w.at;
    const f = out(Math.min(1, (this.clock - this.starts[beat]!) / FALL));
    const { places, row: h } = this.field;
    const column = places[w.lane]!;
    const y = column.y + (row - 1 + f) * h;
    const sway = Math.sin(this.clock * 2.200 + i * 1.700) * 4;
    return { x: column.x + this.side[i]! * h * 0.62 + sway, y: y + Math.cos(this.clock * 1.700 + i) * 3, seen: row > 2 ? 1 - f : row === 0 ? 0.3 + f * 0.7 : 1 };
  }

  private act(e: NightEvent, hooks: NightHooks): void {
    if (e.type === 'leak') {
      const p = this.field.places[6 + e.lane]!;
      this.puff(p.x, p.y + this.field.row * 0.4, '#201c3a', 12, 60);
      if (e.broke) this.glows.push({ x: p.x, y: p.y, r: this.field.row, colours: ['#ff4b3a'], life: 0.9, age: 0, ring: true });
      this.hp[e.wisp] = 0;
      return hooks.leak(e);
    }
    if (e.type === 'hit') {
      const from = this.field.places[e.from]!;
      const to = this.spot(e.wisp);
      this.hp[e.wisp]! -= e.dmg;
      this.flinch[e.wisp] = 1;
      if (to) {
        const colour = e.own ? COLOURS[this.wisps[e.wisp]!.kind] : '#8f8bb0';
        const bend = (from.x < to.x ? -1 : 1) * 14;
        this.strokes.push({ path: [[from.x, from.y], [(from.x + to.x) / 2 + bend, (from.y + to.y) / 2 - 12], [to.x, to.y]], colour, width: e.own ? 5 : 2, life: e.own ? 0.32 : 0.2, age: 0 });
        this.puff(to.x, to.y, colour, e.gone ? 11 : e.own ? 5 : 2, e.gone ? 120 : 60);
      }
      return hooks.hit(e);
    }
    const a = this.field.places[e.a]!;
    const b = this.field.places[e.b]!;
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;
    for (const c of e.cells) this.sweepCell(e.kinds, c, x, y, 1);
    for (const h of e.hits) {
      this.hp[h.wisp]! -= OWN;
      this.flinch[h.wisp] = 1;
      const p = this.spot(h.wisp);
      if (p) this.puff(p.x, p.y, COLOURS[this.wisps[h.wisp]!.kind], 14, 160);
    }
    const colours = e.kinds.map((k) => COLOURS[k]);
    this.words.push({ text: pairName(e.kinds), sub: e.chain > 1 ? S.chain(e.chain) : '', x: Math.min(this.field.width - 56, Math.max(56, x)), y, size: 20 + Math.min(12, e.hits.length * 2.500), colours, life: 0.95, age: 0 });
    hooks.burst(e);
  }

  private puff(x: number, y: number, colour: string, n: number, speed: number): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -20, size: 2 + Math.random() * 3, colour, life: 0.35 + Math.random() * 0.3, age: 0, look: 'dot' });
    }
  }

  /** One place swept by a pair. Every pair moves in its own way; (x, y) is where the two meet. */
  private sweepCell(kinds: readonly Kind[], cell: number, x: number, y: number, force: number): void {
    const p = this.field.places[cell]!;
    const h = this.field.row;
    const [c1, c2] = [COLOURS[kinds[0]!], COLOURS[kinds[1]!]];
    const mix = (i: number): string => (i % 2 ? c1 : c2);
    const add = (n: number, make: (i: number) => Partial<Spark>): void => {
      for (let i = 0; i < n * force; i++) this.sparks.push({ x: p.x, y: p.y, vx: 0, vy: 0, g: 0, size: 3, colour: mix(i), life: 0.7, age: 0, look: 'dot', ...make(i) });
    };
    const stroke = (path: [number, number][], i: number, width = 5, life = 0.5): void => void this.strokes.push({ path, colour: mix(i), width, life, age: 0 });
    this.glows.push({ x: p.x, y: p.y, r: h * 0.62, colours: [c1, c2], life: 0.55, age: 0, ring: false });
    switch (pairKey(kinds)) {
      case '01': // Coins and hearts hop.
        return add(8, () => ({ x: p.x + spread(h), y: p.y + h * 0.3, vx: spread(60), vy: -190 - Math.random() * 90, g: 620, size: 5, life: 0.8 }));
      case '02': // Petals flutter off.
        return add(9, () => ({ x: p.x + spread(h), y: p.y + spread(h), vx: 30 + spread(80), vy: -60 - Math.random() * 60, g: 20, size: 6, life: 1, look: 'petal' }));
      case '03': // Stars twinkle where they are.
        return add(8, () => ({ x: p.x + spread(h * 1.300), y: p.y + spread(h), size: 4 + Math.random() * 6, life: 0.4 + Math.random() * 0.5, look: 'star' }));
      case '04': // Shells open.
        return add(16, (i) => ({ vx: Math.cos(i * 0.393) * 150, vy: Math.sin(i * 0.393) * 150, g: 160, size: 3.500, life: 0.75 }));
      case '12': // Beams along the row and the column.
        stroke([[p.x - h * 0.7, p.y], [p.x + h * 0.7, p.y]], 1, 9, 0.4);
        return stroke([[p.x, p.y - h * 0.55], [p.x, p.y + h * 0.55]], 0, 9, 0.4);
      case '13': // A vine grows from the pair to the place.
        stroke([[x, y], [(x + p.x) / 2 + 26, (y + p.y) / 2 - 22], [p.x, p.y]], 0, 6, 0.8);
        return add(5, () => ({ x: p.x + spread(h * 0.8), y: p.y + spread(h * 0.8), size: 6, life: 0.8, look: 'petal' }));
      case '14': { // Lightning.
        const path: [number, number][] = [[p.x + spread(20), p.y - h]];
        for (let i = 1; i < 5; i++) path.push([p.x + spread(34), p.y - h + (i * h) / 4]);
        stroke(path, 1, 5, 0.38);
        return add(6, () => ({ vx: spread(200), vy: -Math.random() * 140, g: 500, size: 4 }));
      }
      case '23': // Shoots go up.
        return [-0.4, -0.1, 0.2, 0.45].forEach((d, i) => stroke([[p.x + d * h, p.y + h * 0.5], [p.x + d * h + 6, p.y], [p.x + d * h, p.y - h * (0.3 + Math.random() * 0.3)]], i, 6, 0.6));
      case '24': // Paper rains.
        return add(10, () => ({ x: p.x + spread(h * 1.200), y: p.y - h * 0.6, vx: spread(50), vy: 60 + Math.random() * 90, g: 60, size: 5, life: 0.9, look: 'petal' }));
      default: // Calm rings.
        this.glows.push({ x: p.x, y: p.y, r: h * 0.8, colours: [c1], life: 0.7, age: 0, ring: true }, { x: p.x, y: p.y, r: h * 0.5, colours: [c2], life: 0.9, age: 0, ring: true });
    }
  }

  private draw(dt: number): void {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.field.width, this.field.height);
    ctx.lineCap = ctx.lineJoin = 'round';
    const live = <T extends { age: number; life: number }>(list: T[], each: (item: T, left: number) => void): T[] => {
      for (const item of list) {
        item.age += dt;
        const left = 1 - item.age / item.life;
        if (left <= 0) continue;
        ctx.save();
        each(item, left);
        ctx.restore();
      }
      return list.filter((item) => item.age < item.life);
    };
    this.glows = live(this.glows, (g, left) => {
      const r = g.ring ? g.r * out(1 - left) : g.r;
      ctx.globalAlpha = left * (g.ring ? 0.9 : 0.75);
      if (g.ring) {
        ctx.strokeStyle = g.colours[0]!;
        ctx.lineWidth = 5 * left + 1;
        ctx.beginPath();
        ctx.arc(g.x, g.y, r, 0, 6.283);
        return ctx.stroke();
      }
      const fill = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, r);
      fill.addColorStop(0, g.colours[0]!);
      fill.addColorStop(0.55, `${g.colours[1] ?? g.colours[0]}99`);
      fill.addColorStop(1, `${g.colours[1] ?? g.colours[0]}00`);
      ctx.fillStyle = fill;
      ctx.fillRect(g.x - r, g.y - r, r * 2, r * 2);
    });
    this.wisps.forEach((w, i) => {
      if (this.hp[i]! <= 0) return;
      const p = this.spot(i);
      if (p) this.wisp(w, p.x, p.y, p.seen, 0.62 + 0.38 * (this.hp[i]! / OWN), this.flinch[i]!, i);
      this.flinch[i] = Math.max(0, this.flinch[i]! - dt * 5);
    });
    this.strokes = live(this.strokes, (s, left) => {
      ctx.globalAlpha = Math.min(1, left * 1.600);
      ctx.beginPath();
      const [first, ...rest] = s.path;
      ctx.moveTo(...first!);
      if (rest.length === 2) ctx.quadraticCurveTo(...rest[0]!, ...rest[1]!);
      else for (const q of rest) ctx.lineTo(...q);
      ctx.strokeStyle = s.colour;
      ctx.lineWidth = s.width * left + 2;
      ctx.stroke();
      ctx.strokeStyle = '#fff8e0';
      ctx.lineWidth = s.width * left * 0.35;
      ctx.stroke();
    });
    this.sparks = live(this.sparks, (s, left) => {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += s.g * dt;
      ctx.globalAlpha = Math.min(1, left * 2);
      ctx.fillStyle = s.colour;
      ctx.translate(s.x, s.y);
      if (s.look === 'petal') {
        ctx.rotate(s.age * 5 + s.vx);
        ctx.fillRect(-s.size, -s.size / 2, s.size * 2, s.size);
      } else if (s.look === 'star') {
        const r = s.size * Math.sin(left * 3.140);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) ctx.lineTo(Math.cos(i * 0.785) * (i % 2 ? r * 0.35 : r * 1.600), Math.sin(i * 0.785) * (i % 2 ? r * 0.35 : r * 1.600));
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, s.size * (0.4 + left * 0.6), 0, 6.283);
        ctx.fill();
      }
    });
    this.words = live(this.words, (w, left) => {
      const t = 1 - left;
      const pop = t < 0.16 ? out(t / 0.16) * 1.150 : 1;
      ctx.globalAlpha = Math.min(1, left * 3);
      ctx.translate(w.x, w.y - 26 * t);
      ctx.scale(pop, pop);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#15132b';
      const write = (text: string, y: number, size: number, fill: string | CanvasGradient): void => {
        ctx.font = `800 ${size}px 'Apple SD Gothic Neo', 'Noto Sans KR', system-ui, sans-serif`;
        ctx.strokeText(text, 0, y);
        ctx.fillStyle = fill;
        ctx.fillText(text, 0, y);
      };
      const fill = ctx.createLinearGradient(-w.size * 1.500, 0, w.size * 1.500, 0);
      fill.addColorStop(0.15, w.colours[0]!);
      fill.addColorStop(0.5, '#fffbe8');
      fill.addColorStop(0.85, w.colours[1]!);
      write(w.text, 0, w.size, fill);
      if (w.sub) write(w.sub, -w.size * 0.95, 14, '#ffd98a');
    });
  }

  private wisp(w: Wisp, x: number, y: number, seen: number, scale: number, flinch: number, i: number): void {
    const { ctx } = this;
    const r = this.field.row * 0.17 * scale;
    ctx.save();
    ctx.globalAlpha = seen;
    ctx.translate(x + Math.sin(flinch * 20) * flinch * 4, y);
    // The tail: three fading puffs, blown up and about.
    for (let n = 3; n > 0; n--) {
      ctx.globalAlpha = seen * (0.5 - n * 0.12);
      ctx.fillStyle = n % 2 ? '#2a2548' : COLOURS[w.kind];
      ctx.beginPath();
      ctx.arc(Math.sin(this.clock * 3 + i + n) * 3.500 * n * 0.6, -r * 0.62 * n, r * (1 - n * 0.2), 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = seen;
    ctx.beginPath();
    for (let a = 0; a <= 30; a++) {
      const t = (a / 30) * 6.283;
      const wave = r * (1 + 0.1 * Math.sin(t * 3 + this.clock * 4 + i));
      ctx.lineTo(Math.cos(t) * wave, Math.sin(t) * wave);
    }
    ctx.fillStyle = flinch > 0.5 ? '#fff4d0' : '#15122a';
    ctx.strokeStyle = COLOURS[w.kind];
    ctx.lineWidth = w.hp > OWN ? 3.500 : 2;
    ctx.fill();
    ctx.stroke();
    const s = (r * 1.150) / 24;
    ctx.scale(s, s);
    ctx.translate(-12, -12);
    ctx.fillStyle = COLOURS[w.kind];
    ctx.fill(glyphs[w.kind]!, 'evenodd');
    ctx.restore();
  }
}
