/** Everything loose in the air — beans, crumbs, sparks, flames, smoke — on one canvas above the page. */
type Shape = 'bean' | 'crumb' | 'spark' | 'flame' | 'smoke' | 'glow' | 'ring' | 'stamp';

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
  cells?: readonly { x: number; y: number; colour: string; dim: boolean }[];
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
  /** While the play is hurried along, everything is gone sooner too. */
  rate = 1;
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
    this.bits.push({ shape, x, y, vx: 0, vy: 0, g: 0, born: performance.now(), life: life / this.rate, size, grow: 0, colour: '#fff', turn: rand(0, TAU), spin: 0, ...more });
  }

  bean(x: number, y: number, tx: number, ty: number, ms: number, hot: boolean, size = hot ? 5.5 : 4.2): void {
    this.add('bean', x, y, ms, size, { colour: hot ? '#ffcf5a' : '#c23327', to: { x: tx, y: ty, bend: rand(-34, 34) } });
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
  /** Lays the shape of a fire on the board, cell by cell, the way the card shows it. Cells the fire cannot get to are only hinted at. */
  stamp(x: number, y: number, cell: number, cells: readonly { x: number; y: number; colour: string; dim: boolean }[], ms: number): void {
    this.add('stamp', x, y, ms, cell, { cells });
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
      } else if (b.shape === 'stamp') {
        const pop = 0.7 + 0.3 * Math.min(1, p * 6);
        const box = (cx: number, cy: number, side: number, r: number): void => {
          ctx.beginPath();
          ctx.roundRect(cx - side / 2, cy - side / 2, side, side, r);
        };
        const show = Math.min(1, fade * 4);
        for (const c of b.cells!) {
          ctx.globalAlpha = show * (c.dim ? 0.3 : 1);
          box(b.x + c.x * size, b.y + c.y * size, (size - 2) * pop, size * 0.22);
          ctx.fillStyle = c.colour;
          if (!c.dim) ctx.fill();
          ctx.lineWidth = c.dim ? 1.5 : 2.5;
          ctx.strokeStyle = '#fff6d8';
          ctx.stroke();
        }
        ctx.globalAlpha = show;
        box(b.x, b.y, size * pop, size / 2);
        ctx.fillStyle = '#5a1410';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffe08a';
        ctx.stroke();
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
