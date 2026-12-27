/** Waits that can all be cut short at once, so a tap can skip a sequence. */
export class Clock {
  skipped = false;
  private readonly pending = new Set<() => void>();

  wait(ms: number): Promise<void> {
    if (this.skipped || ms <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      const done = (): void => {
        clearTimeout(timer);
        this.pending.delete(done);
        resolve();
      };
      const timer = setTimeout(done, ms);
      this.pending.add(done);
    });
  }
  skip(): void {
    this.skipped = true;
    for (const done of [...this.pending]) done();
  }
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Bit {
  x: number; y: number; vx: number; vy: number;
  age: number; life: number; size: number; spin: number; color: string; paper: boolean; pull: number;
}

/** Sparks and paper scraps on one canvas over the page. It draws only while something is flying. */
export class Sparks {
  private bits: Bit[] = [];
  private last = 0;
  private readonly g: CanvasRenderingContext2D | null;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d');
  }

  resize(): void {
    const ratio = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = this.canvas.clientWidth * ratio;
    this.canvas.height = this.canvas.clientHeight * ratio;
    this.g?.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  burst(x: number, y: number, count: number, colors: string[], speed: number, options: { size?: number; paper?: boolean; up?: number; life?: number } = {}): void {
    if (calm) count = Math.ceil(count / 4);
    const { size = 5, paper = false, up = 0, life = 0.6 } = options;
    for (let i = 0; i < count && this.bits.length < 320; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.bits.push({
        x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - up, age: 0, life: life * (0.6 + Math.random() * 0.6),
        size: size * (0.5 + Math.random()), spin: Math.random() * 6, color: colors[i % colors.length]!, paper, pull: paper ? 420 : 620,
      });
    }
    if (!this.last) requestAnimationFrame((t) => this.frame(t));
  }

  clear(): void {
    this.bits = [];
  }

  private frame(now: number): void {
    const { g, canvas } = this;
    if (!g) return;
    const dt = Math.min(0.04, this.last ? (now - this.last) / 1000 : 0.016);
    this.last = now;
    g.clearRect(0, 0, canvas.width, canvas.height);
    this.bits = this.bits.filter((b) => (b.age += dt) < b.life);
    for (const b of this.bits) {
      b.vy += b.pull * dt;
      b.vx *= 1 - 1.6 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const left = 1 - b.age / b.life;
      g.globalAlpha = Math.min(1, left * 2);
      g.fillStyle = b.color;
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.spin + b.age * 7);
      if (b.paper) g.fillRect(-b.size / 2, -b.size, b.size, b.size * 2 * Math.abs(Math.cos(b.age * 9 + b.spin)));
      else {
        const r = b.size * left;
        g.fillRect(-r / 2, -r / 2, r, r);
      }
      g.restore();
    }
    g.globalAlpha = 1;
    if (this.bits.length) requestAnimationFrame((t) => this.frame(t));
    else this.last = 0;
  }
}

/** Restarts-safe scale punch. */
export function punch(el: Element, scale: number, ms = 220): void {
  el.animate([{ transform: `scale(${scale})` }, { transform: `scale(${1 - (scale - 1) * 0.25})`, offset: 0.55 }, { transform: 'scale(1)' }], {
    duration: ms,
    easing: 'ease-out',
  });
}

export function shake(el: Element, size: number, ms: number): void {
  if (calm || size < 1) return;
  const frames: Keyframe[] = [];
  const count = Math.max(4, Math.round(ms / 32));
  for (let i = 0; i <= count; i++) {
    const left = size * (1 - i / count);
    const side = i % 2 ? 1 : -1;
    frames.push({ transform: `translate(${side * left}px, ${(i % 4 < 2 ? 1 : -1) * left * 0.6}px) rotate(${side * left * 0.05}deg)` });
  }
  el.animate(frames, { duration: ms });
}

/** Counts a number up in `set`, ending exactly on `to`. */
export async function countUp(clock: Clock, from: number, to: number, ms: number, set: (value: number) => void): Promise<void> {
  const frames = Math.floor(ms / 28);
  for (let i = 1; i < frames && !clock.skipped; i++) {
    const t = i / frames;
    set(Math.round(from + (to - from) * (1 - (1 - t) ** 2.2)));
    await clock.wait(28);
  }
  set(to);
}

/** 0 for a plain move, up to 4 for a six-figure one. */
export const tierOf = (total: number): number => (total >= 100000 ? 4 : total >= 10000 ? 3 : total >= 1000 ? 2 : total >= 150 ? 1 : 0);
