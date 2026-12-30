import { SHAPES, type Kind } from '../core';

/** Everything loose in the air — beans, crumbs, sparks, flames, smoke — on one canvas above the page. */
type Shape = 'bean' | 'crumb' | 'spark' | 'flame' | 'smoke' | 'glow' | 'ring' | 'ray';

interface Bit {
  shape: Shape;
  x: number; y: number;
  vx: number; vy: number;
  /** Downward pull, px/s². */
  g: number;
  born: number; life: number;
  size: number; grow: number;
  colour: string;
  turn: number; spin: number;
  /** Beans fly to a point instead of drifting. */
  to?: { x: number; y: number; bend: number };
  /** Rays shoot this far and carry a head of this size. */
  reach?: { x: number; y: number; head: number };
}

const TAU = Math.PI * 2;
const rand = (a: number, b: number): number => a + Math.random() * (b - a);

function sprite(stops: [number, string][]): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const fill = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, colour] of stops) fill.addColorStop(at, colour);
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

export class Fx {
  readonly el = document.createElement('canvas');
  private readonly ctx = this.el.getContext('2d')!;
  private bits: Bit[] = [];
  private last = 0;
  private dirty = false;
  private readonly hot = sprite([[0, 'rgba(255,240,180,1)'], [0.3, 'rgba(255,170,50,.85)'], [0.65, 'rgba(235,70,20,.35)'], [1, 'rgba(160,20,0,0)']]);
  private readonly warm = sprite([[0, 'rgba(255,214,120,.8)'], [0.5, 'rgba(255,160,60,.25)'], [1, 'rgba(255,120,30,0)']]);
  private readonly grey = sprite([[0, 'rgba(205,205,225,.5)'], [0.6, 'rgba(180,180,210,.18)'], [1, 'rgba(180,180,210,0)']]);

  constructor() {
    this.el.className = 'fx';
  }

  resize(w: number, h: number): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.el.width = Math.round(w * dpr);
    this.el.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private add(shape: Shape, x: number, y: number, life: number, size: number, more: Partial<Bit> = {}): void {
    if (this.bits.length > 700) return;
    this.bits.push({ shape, x, y, vx: 0, vy: 0, g: 0, born: performance.now(), life, size, grow: 0, colour: '#fff', turn: rand(0, TAU), spin: 0, ...more });
  }

  bean(x: number, y: number, tx: number, ty: number, ms: number, hot: boolean): void {
    this.add('bean', x, y, ms, hot ? 5.5 : 4.2, { colour: hot ? '#ffcf5a' : '#c23327', to: { x: tx, y: ty, bend: rand(-34, 34) } });
  }
  crumbs(x: number, y: number, colour: string, n: number): void {
    for (let i = 0; i < n; i++) this.add('crumb', x, y, rand(280, 520), rand(2, 4.5), { colour, vx: rand(-90, 90), vy: rand(-150, -20), g: 520, spin: rand(-9, 9) });
  }
  sparks(x: number, y: number, n: number, speed: number): void {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const v = rand(0.35, 1) * speed;
      this.add('spark', x, y, rand(260, 620), rand(1.4, 2.8), { colour: Math.random() < 0.5 ? '#ffe28a' : '#ff9a3c', vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.25, g: 260 });
    }
  }
  flame(x: number, y: number, size: number, n: number): void {
    for (let i = 0; i < n; i++) this.add('flame', x + rand(-0.3, 0.3) * size, y + rand(-0.2, 0.3) * size, rand(280, 560), size * rand(0.7, 1.15), { vx: rand(-14, 14), vy: rand(-95, -35), grow: -size * 0.9 });
  }
  smoke(x: number, y: number, size: number): void {
    this.add('smoke', x + rand(-6, 6), y, rand(900, 1500), size, { vx: rand(-7, 7), vy: rand(-34, -20), grow: size * 0.9 });
  }
  glow(x: number, y: number, size: number, ms: number): void {
    this.add('glow', x, y, ms, size, { grow: size * 0.5 });
  }
  ring(x: number, y: number, size: number, ms: number, colour = '#ffd98a'): void {
    this.add('ring', x, y, ms, size, { colour });
  }
  private ray(x: number, y: number, dx: number, dy: number, width: number, head: number, colour: string, ms: number): void {
    this.add('ray', x, y, ms, width, { colour, reach: { x: dx, y: dy, head } });
  }
  /** The way a luck's fire moves out of the tag it took: always its full shape, whatever is left there to burn. */
  shape(kind: Kind, x: number, y: number, cell: number): void {
    if (kind === 1) {
      // A coin rolls off each way along the row.
      for (const d of [-1, 1]) this.ray(x, y, d * cell * 2.6, 0, cell * 0.3, cell * 0.34, '#ffc53d', 330);
    } else if (kind === 2) {
      // One long brush stroke, up and down.
      for (const d of [-1, 1]) this.ray(x, y, 0, d * cell * 2.6, cell * 0.42, 0, '#9fd0ff', 330);
    } else if (kind === 0) {
      for (const [dx, dy] of SHAPES[0]) this.ray(x, y, dx * cell * 1.5, dy * cell * 1.5, cell * 0.13, cell * 0.17, '#ff9ec2', 300);
    } else if (kind === 3) {
      for (const [dx, dy] of SHAPES[3]) this.ray(x, y, dx * cell * 1.4, dy * cell * 1.4, cell * 0.3, cell * 0.22, '#b6f06a', 340);
    } else {
      this.ring(x, y, cell * 2.6, 340, '#d9b8ff');
      for (const [dx, dy] of SHAPES[4]) this.add('spark', x + dx * cell, y + dy * cell, 260, 2.6, { colour: '#ffe9a8', vx: dx * 40, vy: dy * 40 });
    }
  }
  clear(): void {
    this.bits = [];
  }

  /** Called once per frame. */
  draw(now: number): void {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.bits.length && !this.dirty) return;
    const { ctx } = this;
    ctx.clearRect(0, 0, this.el.width, this.el.height);
    this.dirty = this.bits.length > 0;
    this.bits = this.bits.filter((b) => now - b.born < b.life);
    for (const b of this.bits) {
      const p = Math.max(0, (now - b.born) / b.life);
      const fade = 1 - p;
      if (b.to) {
        const { x, y } = this.along(b, p);
        const tail = this.along(b, Math.max(0, p - 0.22));
        ctx.globalAlpha = 0.45;
        ctx.strokeStyle = b.colour;
        ctx.lineWidth = b.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = b.colour;
        ctx.beginPath();
        ctx.ellipse(x, y, b.size * 1.15, b.size * 0.85, b.turn + p * 6, 0, TAU);
        ctx.fill();
        continue;
      }
      b.vy += b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
      const size = Math.max(0.1, b.size + b.grow * p);
      if (b.shape === 'crumb') {
        ctx.globalAlpha = fade;
        ctx.fillStyle = b.colour;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.turn);
        ctx.fillRect(-size / 2, -size / 3, size, size * 0.66);
        ctx.restore();
      } else if (b.shape === 'spark') {
        ctx.globalAlpha = fade;
        ctx.strokeStyle = b.colour;
        ctx.lineWidth = size;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035);
        ctx.stroke();
      } else if (b.shape === 'ray') {
        const { x, y, head } = b.reach!;
        const tip = 1 - (1 - Math.min(1, p * 1.9)) ** 2;
        const tail = Math.max(0, p * 1.7 - 0.7);
        ctx.globalAlpha = Math.min(1, fade * 1.8);
        ctx.lineCap = 'round';
        for (const [width, colour] of [[size * 1.9, 'rgba(255,120,40,.45)'], [size, b.colour]] as const) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(b.x + x * tail, b.y + y * tail);
          ctx.lineTo(b.x + x * tip, b.y + y * tip);
          ctx.stroke();
        }
        if (head) {
          ctx.fillStyle = b.colour;
          ctx.strokeStyle = '#fff6d8';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(b.x + x * tip, b.y + y * tip, head, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
      } else if (b.shape === 'ring') {
        ctx.globalAlpha = fade * 0.8;
        ctx.strokeStyle = b.colour;
        ctx.lineWidth = 1 + 5 * fade;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size * (0.2 + 0.8 * (1 - fade * fade)), 0, TAU);
        ctx.stroke();
      } else {
        ctx.globalAlpha = b.shape === 'smoke' ? Math.min(1, p * 5) * fade : fade;
        if (b.shape !== 'smoke') ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(b.shape === 'smoke' ? this.grey : b.shape === 'glow' ? this.warm : this.hot, b.x - size, b.y - size, size * 2, size * 2);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.globalAlpha = 1;
  }

  private along(b: Bit, p: number): { x: number; y: number } {
    const { x, y, bend } = b.to!;
    const mx = (b.x + x) / 2 + bend;
    const my = (b.y + y) / 2 - 18;
    const q = 1 - p;
    return { x: q * q * b.x + 2 * q * p * mx + p * p * x, y: q * q * b.y + 2 * q * p * my + p * p * y };
  }
}
