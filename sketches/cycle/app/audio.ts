/** Small synthesised sounds. Everything here fails silently where audio is unavailable. */
const SCALE = [0, 2, 4, 7, 9]; // major pentatonic
const pitch = (step: number, base = 330): number => base * 2 ** ((SCALE[step % 5]! + 12 * Math.floor(step / 5)) / 12);

interface Tone {
  f: number;
  /** Frequency at the end, for slides. */
  to?: number;
  type?: OscillatorType;
  dur: number;
  gain: number;
  at?: number;
}

export class Sound {
  muted = false;
  /** Above 1 the play is being hurried along, and most sounds are left out. */
  rate = 1;
  private lastQuick = 0;
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  private hiss: AudioBuffer | null = null;

  /** Call from a user gesture. */
  unlock(): void {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        const limiter = this.ctx.createDynamicsCompressor();
        limiter.connect(this.ctx.destination);
        this.out = limiter;
        this.hiss = this.ctx.createBuffer(1, this.ctx.sampleRate / 2, this.ctx.sampleRate);
        const data = this.hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = null;
    }
  }

  private run(play: (ctx: AudioContext, out: AudioNode) => void): void {
    if (this.muted || !this.ctx || !this.out || this.ctx.state !== 'running') return;
    if (this.rate > 1) {
      if (this.ctx.currentTime - this.lastQuick < 0.045) return;
      this.lastQuick = this.ctx.currentTime;
    }
    try {
      play(this.ctx, this.out);
    } catch {
      // A sound is never worth an error.
    }
  }

  private envelope(ctx: AudioContext, out: AudioNode, start: number, dur: number, gain: number): GainNode {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    g.connect(out);
    return g;
  }

  private tone({ f, to, type = 'triangle', dur, gain, at = 0 }: Tone): void {
    this.run((ctx, out) => {
      const start = ctx.currentTime + at;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f, start);
      if (to) osc.frequency.exponentialRampToValueAtTime(to, start + dur);
      osc.connect(this.envelope(ctx, out, start, dur, gain));
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  }

  private noise(dur: number, gain: number, cutoff: number, at = 0): void {
    this.run((ctx, out) => {
      const start = ctx.currentTime + at;
      const src = ctx.createBufferSource();
      src.buffer = this.hiss;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, start);
      filter.frequency.exponentialRampToValueAtTime(80, start + dur);
      src.connect(filter);
      filter.connect(this.envelope(ctx, out, start, dur, gain));
      src.start(start, 0, dur);
    });
  }

  /** Filtered noise whose centre slides from `f` to `to`: whooshes and hisses. */
  private sweep(f: number, to: number, dur: number, gain: number, at = 0, q = 0.8): void {
    this.run((ctx, out) => {
      const start = ctx.currentTime + at;
      const src = ctx.createBufferSource();
      src.buffer = this.hiss;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = q;
      filter.frequency.setValueAtTime(f, start);
      filter.frequency.exponentialRampToValueAtTime(to, start + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(gain, start + dur * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(out);
      src.start(start);
      src.stop(start + dur + 0.02);
    });
  }

  /** An item hits the 액. Bigger numbers sound lower and fuller. */
  hit(n: number): void {
    const step = Math.max(0, 8 - Math.floor(Math.log2(n + 1) * 1.6));
    this.tone({ f: pitch(step, 330), dur: 0.12, gain: Math.min(0.09 + n * 0.004, 0.2) });
    this.sweep(3000, 1500, 0.05, 0.16, 0, 1.2);
  }
  arrow(): void {
    this.sweep(900, 3200, 0.16, 0.3, 0, 2);
  }
  salt(): void {
    [0, 0.04, 0.08, 0.12].forEach((at) => this.sweep(6500, 4200, 0.05, 0.22, at, 1.5));
  }
  fan(): void {
    this.sweep(260, 900, 0.42, 0.6, 0, 0.7);
  }
  bell(wind: boolean): void {
    for (const f of wind ? [1319, 1976, 2637] : [1047, 1568]) this.tone({ f, type: 'sine', dur: wind ? 0.8 : 0.45, gain: 0.07 });
  }
  /** What the element does as it lands; `big` when a neighbour helped. */
  fire(big: boolean): void {
    this.sweep(big ? 380 : 700, big ? 1500 : 1100, big ? 0.5 : 0.25, big ? 0.55 : 0.25);
    if (big) this.tone({ f: 95, to: 50, type: 'sine', dur: 0.35, gain: 0.3 });
  }
  bolt(big: boolean): void {
    this.sweep(5200, 300, big ? 0.4 : 0.2, big ? 0.6 : 0.35, 0, 0.6);
    this.tone({ f: big ? 90 : 160, to: 45, type: 'sawtooth', dur: big ? 0.35 : 0.15, gain: 0.12 });
  }
  water(ice: boolean): void {
    if (ice) [2093, 2637, 3136].forEach((f, i) => this.tone({ f, dur: 0.22, gain: 0.05, at: i * 0.03 }));
    else this.tone({ f: 340, to: 760, type: 'sine', dur: 0.12, gain: 0.12 });
  }
  /** Fire that goes out on the board. */
  fizz(): void {
    this.sweep(4200, 700, 0.45, 0.35, 0, 0.7);
  }
  /** A small hit jumps off the shell. */
  ting(): void {
    this.tone({ f: 1760, to: 1480, type: 'square', dur: 0.05, gain: 0.03 });
    this.tone({ f: 2640, dur: 0.16, gain: 0.05 });
  }
  /** A layer of shell comes off. */
  crack(): void {
    this.noise(0.09, 0.45, 5200);
    this.noise(0.16, 0.3, 2400, 0.07);
    this.tone({ f: 420, to: 90, type: 'square', dur: 0.14, gain: 0.1 });
  }
  /** Goes past in the fog. */
  whiff(): void {
    this.sweep(1400, 400, 0.18, 0.16, 0, 1);
  }
  /** Time gained. */
  gain(): void {
    this.tone({ f: 660, to: 990, type: 'sine', dur: 0.14, gain: 0.09 });
  }
  /** Bounced off, or of no use against this 액. */
  dull(): void {
    this.tone({ f: 190, to: 150, type: 'square', dur: 0.06, gain: 0.05 });
  }
  shield(): void {
    this.tone({ f: 587, to: 660, type: 'sine', dur: 0.18, gain: 0.09 });
  }
  /** The 액 strikes the lantern; `through` when the shield did not hold it all. */
  blow(through: boolean): void {
    this.tone({ f: through ? 120 : 210, to: through ? 55 : 170, type: 'sine', dur: 0.2, gain: through ? 0.3 : 0.12 });
    this.noise(0.12, through ? 0.2 : 0.06, through ? 700 : 1500);
  }
  /** Something is laid down. */
  thud(): void {
    this.tone({ f: 185, to: 90, type: 'sine', dur: 0.1, gain: 0.22 });
    this.noise(0.04, 0.12, 1100);
  }
  lift(): void {
    this.tone({ f: 420, to: 560, type: 'sine', dur: 0.07, gain: 0.08 });
  }
  /** Two of the same become a stronger one. */
  merge(lv: number): void {
    const up = lv * 2;
    this.tone({ f: pitch(up, 392), to: pitch(up + 3, 392), type: 'sine', dur: 0.16, gain: 0.16 });
    [2, 4, 5].forEach((s, i) => this.tone({ f: pitch(s + up, 392), dur: 0.5, gain: 0.12, at: 0.12 + i * 0.04 }));
  }
  /** Two different items become a new one. */
  fuse(): void {
    this.sweep(260, 2400, 0.45, 0.4);
    this.tone({ f: 120, to: 42, type: 'sine', dur: 0.4, gain: 0.4 });
    [0, 2, 3, 5, 7].forEach((s, i) => this.tone({ f: pitch(s, 392), dur: 0.8, gain: 0.12, at: 0.16 + i * 0.05 }));
  }
  no(): void {
    this.tone({ f: 210, to: 150, dur: 0.14, gain: 0.1 });
  }
  win(): void {
    [0, 2, 3, 5].forEach((s, i) => this.tone({ f: pitch(s, 392), dur: 0.8, gain: 0.13, at: i * 0.08 }));
    this.tone({ f: 196, type: 'sine', dur: 1.2, gain: 0.16 });
  }
  lose(): void {
    [294, 262, 220].forEach((f, i) => this.tone({ f, dur: 0.35, gain: 0.12, at: i * 0.13 }));
  }
  kite(): void {
    this.sweep(300, 1500, 1.6, 0.3, 0.05);
    [0, 2, 3, 5, 7, 8, 10].forEach((s, i) => this.tone({ f: pitch(s, 392), dur: 1.1, gain: 0.12, at: 0.25 + i * 0.14 }));
  }
  /** Two short barks. */
  bark(): void {
    for (const at of [0, 0.17]) {
      this.tone({ f: 430, to: 170, type: 'sawtooth', dur: 0.13, gain: 0.2, at });
      this.sweep(1300, 500, 0.12, 0.4, at, 1.4);
    }
  }
  /** One of the crowd is gone: higher and higher as the night goes on. `part`: 0 at the first, 1 at the last. */
  kill(part: number): void {
    const f = pitch(Math.round(part * 14), 440);
    this.tone({ f, to: f * 1.5, type: 'sine', dur: 0.09, gain: 0.13 });
    this.sweep(2400, 5200, 0.07, 0.12, 0, 1.4);
  }
  /** A critical hit: a hard, bright crack over the ordinary one. */
  crit(): void {
    this.tone({ f: 2350, to: 1175, type: 'square', dur: 0.07, gain: 0.07 });
    this.tone({ f: 3520, dur: 0.22, gain: 0.07, at: 0.015 });
    this.noise(0.06, 0.45, 7000);
  }
  /** A tool becomes something else: everything climbs. */
  evolve(): void {
    this.sweep(180, 3600, 0.85, 0.5);
    [0, 2, 4, 5, 7, 9, 10].forEach((s, i) => this.tone({ f: pitch(s, 262), dur: 0.35 + i * 0.05, gain: 0.12, at: i * 0.075 }));
    this.tone({ f: 65, to: 130, type: 'sine', dur: 0.8, gain: 0.3 });
  }
  /** Something holds on and holds on: one sound that climbs, and stops short. */
  climb(dur: number): void {
    this.tone({ f: 130, to: 780, type: 'sawtooth', dur, gain: 0.09 });
    this.tone({ f: 196, to: 1170, type: 'triangle', dur, gain: 0.14 });
    this.sweep(300, 4200, dur, 0.35, 0, 1.2);
    for (let i = 0; i < 9; i++) this.noise(0.04, 0.14 + i * 0.02, 1400 + i * 200, (dur * Math.sqrt(i)) / 3);
  }
  /** It breaks off: a crack, a deep blow, and a clear chord that is fuller the more came off. */
  snap(n: number): void {
    this.noise(0.16, 0.8, 6000);
    this.tone({ f: 120, to: 38, type: 'sine', dur: 0.55, gain: 0.5 });
    for (let i = 0; i < n; i++) this.noise(0.09, 0.5, 4200, 0.07 + i * 0.07);
    [0, 2, 4, 5, 7, 9].slice(0, 3 + n).forEach((s, i) => this.tone({ f: pitch(s, 392), dur: 0.9, gain: 0.13, at: 0.14 + i * 0.06 }));
  }
  /** Something is drawn out of the cloth. */
  rustle(): void {
    [0, 0.07, 0.15].forEach((at, i) => this.sweep(900 + i * 300, 2100 + i * 400, 0.09, 0.2, at, 0.9));
  }
  tap(): void {
    this.tone({ f: 520, dur: 0.05, gain: 0.09 });
  }
}

export function buzz(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Not allowed here.
  }
}
