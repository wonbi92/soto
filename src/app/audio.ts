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

  /** The `n`-th piece of a move comes off; the longer the move, the higher. */
  pluck(n: number): void {
    const f = pitch(Math.min(n, 24), 262);
    this.tone({ f, dur: 0.13, gain: 0.17 });
    this.tone({ f: f * 2, type: 'sine', dur: 0.08, gain: 0.05 });
  }
  /** The `n`-th charm of a move goes off. */
  charm(n: number): void {
    const f = pitch(Math.min(n + 2, 14), 392);
    this.tone({ f, type: 'square', dur: 0.12, gain: 0.06 });
    this.tone({ f: f * 1.5, dur: 0.28, gain: 0.15 });
    this.tone({ f: 130, to: 60, type: 'sine', dur: 0.2, gain: 0.4 });
  }
  dud(): void {
    this.tone({ f: 180, to: 120, dur: 0.16, gain: 0.2 });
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
