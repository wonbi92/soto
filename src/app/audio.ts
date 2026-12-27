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

  link(count: number): void {
    this.tone({ f: pitch(count - 1), dur: 0.16, gain: 0.22 });
    this.tone({ f: pitch(count - 1) * 2, type: 'sine', dur: 0.1, gain: 0.07 });
  }
  unlink(count: number): void {
    this.tone({ f: pitch(count - 1), dur: 0.08, gain: 0.1 });
  }
  pop(i: number): void {
    this.tone({ f: 500 + i * 60, to: 900 + i * 80, type: 'sine', dur: 0.06, gain: 0.12 });
  }
  /** The `n`-th charm firing of a move; multipliers ring a fifth on top. */
  fire(n: number, op: string): void {
    const f = pitch(n, 392);
    this.tone({ f, type: 'square', dur: 0.11, gain: 0.07 });
    this.tone({ f, dur: 0.2, gain: 0.2 });
    if (op === 'times') {
      this.tone({ f: f * 1.5, dur: 0.28, gain: 0.16 });
      this.tone({ f: 130, to: 65, type: 'sine', dur: 0.18, gain: 0.4 });
    }
    if (op === 'coins') this.tone({ f: f * 3, type: 'sine', dur: 0.25, gain: 0.12, at: 0.04 });
  }
  slam(tier: number): void {
    this.noise(0.08 + tier * 0.03, 0.16 + tier * 0.05, 1600);
    this.tone({ f: 200, to: 70, type: 'sine', dur: 0.14, gain: 0.35 });
  }
  /** Rising roll while a big total counts up. */
  roll(tier: number): void {
    for (let i = 0; i < 3 + tier * 2; i++) this.tone({ f: pitch(i + tier, 440), type: 'square', dur: 0.05, gain: 0.045, at: i * 0.045 });
  }
  hit(tier: number): void {
    this.tone({ f: 170 - tier * 14, to: 38, type: 'sine', dur: 0.2 + tier * 0.1, gain: 0.5 + tier * 0.08 });
    this.noise(0.1 + tier * 0.09, 0.2 + tier * 0.09, 900 + tier * 1100);
    if (tier >= 3) this.tone({ f: 55, to: 28, type: 'sawtooth', dur: 0.6, gain: 0.22 });
  }
  banish(leader: boolean): void {
    const notes = leader ? [0, 2, 4, 5, 7, 9] : [0, 2, 4, 5];
    notes.forEach((s, i) => {
      this.tone({ f: pitch(s, 523), dur: 0.35, gain: 0.17, at: 0.05 + i * 0.065 });
      this.tone({ f: pitch(s, 1046), type: 'sine', dur: 0.4, gain: 0.06, at: 0.05 + i * 0.065 });
    });
  }
  step(alarm: boolean): void {
    this.tone({ f: 150, to: 90, type: 'sine', dur: 0.1, gain: 0.3 });
    if (alarm) [0, 0.16].forEach((at) => this.tone({ f: 233, type: 'square', dur: 0.12, gain: 0.08, at: 0.12 + at }));
  }
  pick(): void {
    [0, 2, 4].forEach((s, i) => this.tone({ f: pitch(s, 440), dur: 0.2, gain: 0.15, at: i * 0.05 }));
  }
  upgrade(): void {
    [0, 2, 4, 5, 7, 9].forEach((s, i) => this.tone({ f: pitch(s, 440), type: i > 3 ? 'square' : 'triangle', dur: 0.24, gain: i > 3 ? 0.07 : 0.17, at: i * 0.055 }));
  }
  /** Two charms made for each other fire together. */
  pair(): void {
    [0, 4, 9].forEach((s) => this.tone({ f: pitch(s, 392), type: 'sawtooth', dur: 0.45, gain: 0.05 }));
    this.tone({ f: 98, to: 49, type: 'sine', dur: 0.35, gain: 0.45 });
  }
  tap(): void {
    this.tone({ f: 520, dur: 0.05, gain: 0.09 });
  }
  fail(): void {
    [330, 294, 247, 165].forEach((f, i) => this.tone({ f, to: f * 0.94, dur: 0.4, gain: 0.2, at: i * 0.2 }));
  }
  rooster(): void {
    const crow: [number, number, number, number][] = [[520, 760, 0, 0.13], [700, 860, 0.17, 0.13], [800, 1080, 0.34, 0.22], [1080, 620, 0.56, 0.6]];
    for (const [f, to, at, dur] of crow) {
      this.tone({ f, to, type: 'sawtooth', dur, gain: 0.1, at });
      this.tone({ f: f * 2, to: to * 2, type: 'triangle', dur, gain: 0.05, at });
    }
    [0, 2, 4, 5, 7].forEach((s, i) => this.tone({ f: pitch(s, 392), dur: 0.7, gain: 0.13, at: 1.2 + i * 0.09 }));
  }
}

export function buzz(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Not allowed here.
  }
}
