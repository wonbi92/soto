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

  /** The `n`-th tag of one talisman's run: a paper tick that climbs. */
  tick(n: number, chain: number): void {
    const f = pitch(Math.min(n, 5) + Math.min(chain, 9), 392);
    this.sweep(3800, 2200, 0.045, 0.3, 0, 1.2);
    this.tone({ f, dur: 0.1, gain: 0.13 });
    this.tone({ f: f * 2, type: 'sine', dur: 0.06, gain: 0.04 });
  }
  /** One tag burns. */
  crackle(): void {
    this.sweep(1400 + Math.random() * 2400, 700, 0.05, 0.28, Math.random() * 0.03, 2.5);
  }
  /** A talisman sticks to the gate. */
  thud(): void {
    this.tone({ f: 165, to: 70, type: 'sine', dur: 0.12, gain: 0.24 });
    this.noise(0.05, 0.16, 900);
  }
  /** A talisman starts waiting. */
  smoulder(): void {
    this.tone({ f: 98, to: 82, type: 'sine', dur: 0.5, gain: 0.2 });
    this.sweep(500, 260, 0.55, 0.16);
  }
  /** Fire: a whoosh, a boom, crackling, and a chord that climbs with the chain. */
  ignite(chain: number): void {
    // Louder up to a point, and one step higher with every link.
    const c = Math.min(chain, 6);
    const up = Math.min(chain - 1, 11);
    this.sweep(260, 1900 + c * 350, 0.42 + c * 0.05, 0.42 + c * 0.05);
    this.tone({ f: 120, to: 38, type: 'sine', dur: 0.34 + c * 0.05, gain: 0.5 + c * 0.05 });
    for (let i = 0; i < 5 + c * 2; i++) this.sweep(1300 + Math.random() * 2600, 700, 0.045, 0.22, 0.12 + Math.random() * 0.5, 3);
    for (const [i, s] of [0, 2, 3].entries()) this.tone({ f: pitch(s + up, 262), dur: 0.5 + c * 0.07, gain: 0.1 + c * 0.012, at: 0.05 + i * 0.025 });
    if (c > 1) this.tone({ f: pitch(5 + up, 262), type: 'sine', dur: 0.7, gain: 0.12, at: 0.13 });
  }
  /** Two fires become one: two bells a fifth apart that slide together, over the ignition. */
  merge(): void {
    this.tone({ f: 523, to: 784, type: 'sine', dur: 0.2, gain: 0.16 });
    this.tone({ f: 1175, to: 784, type: 'sine', dur: 0.2, gain: 0.12 });
    [784, 1175, 1568].forEach((f, i) => this.tone({ f, dur: 0.6 - i * 0.1, gain: 0.13, at: 0.2 }));
  }
  /** A shape is laid on the board. */
  stamp(n: number, chain: number): void {
    this.tone({ f: pitch(Math.min(n, 5) + Math.min(chain, 10), 196), type: 'sine', dur: 0.09, gain: 0.16 });
  }
  /** A glowing tag calls a talisman from its lane. */
  call(chain: number, seconds: number): void {
    const f = pitch(Math.min(chain, 11), 392);
    this.tone({ f, to: f * 1.5, type: 'sine', dur: seconds, gain: 0.13 });
  }
  /** Fire goes from one talisman to the next. */
  pass(seconds: number): void {
    this.sweep(400, 1700, seconds, 0.3);
  }
  /** The `n`-th talisman that was never needed goes away. */
  spare(n: number): void {
    this.tone({ f: pitch(5 + Math.min(n, 9), 392), type: 'sine', dur: 0.25, gain: 0.12 });
  }
  /** The house gets one light brighter. */
  light(): void {
    [0, 2, 3, 5, 7].forEach((s, i) => {
      this.tone({ f: pitch(s, 392), dur: 0.9, gain: 0.13, at: i * 0.08 });
      this.tone({ f: pitch(s, 784), type: 'sine', dur: 1.1, gain: 0.05, at: i * 0.08 });
    });
    this.tone({ f: 196, type: 'sine', dur: 1.4, gain: 0.16 });
  }
  full(): void {
    this.tone({ f: 140, to: 88, type: 'sine', dur: 0.5, gain: 0.35 });
    [294, 262, 220].forEach((f, i) => this.tone({ f, dur: 0.35, gain: 0.13, at: 0.08 + i * 0.13 }));
  }
  back(): void {
    this.sweep(2200, 400, 0.3, 0.25);
    [5, 3, 2].forEach((s, i) => this.tone({ f: pitch(s, 392), dur: 0.14, gain: 0.1, at: i * 0.06 }));
  }
  kite(): void {
    this.tone({ f: 1250, to: 420, dur: 0.09, gain: 0.2 });
    this.sweep(300, 1500, 1.6, 0.3, 0.05);
    [0, 2, 3, 5, 7, 8, 10].forEach((s, i) => this.tone({ f: pitch(s, 392), dur: 1.1, gain: 0.12, at: 0.25 + i * 0.14 }));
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
