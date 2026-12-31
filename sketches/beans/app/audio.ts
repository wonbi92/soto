/** Small synthesised sounds. Everything here fails silently where audio is unavailable. */
import type { Effect } from '../core/types';

const SCALE = [0, 2, 4, 7, 9]; // major pentatonic
const pitch = (step: number, base = 330): number => base * 2 ** ((SCALE[step % 5]! + 12 * Math.floor(step / 5)) / 12);
interface Tone { f: number; to?: number; type?: OscillatorType; dur: number; gain: number; at?: number }

export class Sound {
  muted = false;
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  private hiss: AudioBuffer | null = null;
  private last: Record<string, number> = {};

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
  /** At most one sound of a kind per `gap` seconds: a full sky would drown itself out. */
  private free(name: string, gap: number): boolean {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
    const now = this.ctx.currentTime;
    if (now - (this.last[name] ?? -1) < gap) return false;
    this.last[name] = now;
    return true;
  }
  private tone({ f, to, type = 'triangle', dur, gain, at = 0 }: Tone): void {
    const { ctx, out } = this;
    if (!ctx || !out || this.muted || ctx.state !== 'running') return;
    const start = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f, start);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, start + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g).connect(out);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }
  /** Filtered noise whose centre slides from `f` to `to`. */
  private sweep(f: number, to: number, dur: number, gain: number, at = 0, q = 0.8): void {
    const { ctx, out } = this;
    if (!ctx || !out || this.muted || ctx.state !== 'running') return;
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
    g.gain.exponentialRampToValueAtTime(gain, start + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter).connect(g).connect(out);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  /** A handful leaves the bowl. */
  scatter(): void {
    this.sweep(700, 2600, 0.3, 0.35);
    for (let i = 0; i < 9; i++) this.sweep(2600 + i * 140, 1500, 0.03, 0.3, i * 0.045, 4);
  }
  /** A bean on 액: a dry tick that climbs as the throw goes on. */
  hit(worn: number, strong: boolean): void {
    if (!this.free('hit', 0.035)) return;
    const f = pitch(Math.min(14, Math.floor(Math.sqrt(worn))), 294);
    this.tone({ f, dur: 0.07, gain: strong ? 0.13 : 0.08 });
    this.sweep(3200, 1800, 0.03, 0.2, 0, 2);
  }
  /** A 액 is gone. */
  clear(n: number): void {
    if (!this.free('clear', 0.05)) return;
    const s = Math.min(n, 14);
    this.tone({ f: pitch(s, 392), dur: 0.28, gain: 0.15 });
    this.tone({ f: pitch(s + 2, 784), type: 'sine', dur: 0.35, gain: 0.07, at: 0.03 });
    this.tone({ f: 170, to: 60, type: 'sine', dur: 0.14, gain: 0.25 });
  }
  effect(name: Effect): void {
    if (!this.free(name, 0.09)) return;
    if (name === 'bolt') { this.sweep(5000, 300, 0.28, 0.6); this.tone({ f: 1568, to: 1175, dur: 0.18, gain: 0.1 }); }
    else if (name === 'cross') { this.sweep(500, 2800, 0.24, 0.5); this.tone({ f: 220, to: 440, dur: 0.2, gain: 0.14 }); }
    else if (name === 'burst' || name === 'top') { this.tone({ f: 130, to: 45, type: 'sine', dur: 0.3, gain: 0.45 }); for (let i = 0; i < 6; i++) this.sweep(2500 + i * 300, 900, 0.05, 0.25, 0.08 + i * 0.05, 3); }
    else if (name === 'ring') { this.tone({ f: 196, to: 98, type: 'sine', dur: 0.28, gain: 0.32 }); this.sweep(400, 1400, 0.2, 0.25); }
    else if (name === 'vine') this.tone({ f: pitch((this.step = (this.step + 1) % 8), 262), type: 'sine', dur: 0.16, gain: 0.13 });
    else if (name === 'chain') this.tone({ f: pitch((this.step = (this.step + 2) % 10), 784), type: 'sine', dur: 0.16, gain: 0.09 });
    else if (name === 'spark') this.sweep(4200, 2200, 0.07, 0.35, 0, 3);
    else if (name === 'home') this.tone({ f: 660, to: 990, type: 'sine', dur: 0.12, gain: 0.08 });
    else if (name === 'split') this.tone({ f: 880, to: 1320, dur: 0.08, gain: 0.09 });
    else if (name === 'jump') this.tone({ f: 200, to: 420, type: 'sine', dur: 0.12, gain: 0.16 });
  }
  private step = 0;
  /** The sky comes a row closer. */
  sink(): void { this.tone({ f: 92, to: 62, type: 'sine', dur: 0.4, gain: 0.35 }); this.sweep(300, 160, 0.4, 0.2); }
  tap(): void { this.tone({ f: 520, dur: 0.05, gain: 0.09 }); }
  hang(): void { this.tone({ f: 165, to: 70, type: 'sine', dur: 0.12, gain: 0.3 }); this.sweep(1800, 900, 0.06, 0.25); }
  /** Two talismans become one pair. */
  pair(): void {
    this.tone({ f: 523, to: 784, type: 'sine', dur: 0.2, gain: 0.16 });
    this.tone({ f: 1175, to: 784, type: 'sine', dur: 0.2, gain: 0.12 });
    [784, 1175, 1568].forEach((f, i) => this.tone({ f, dur: 0.6 - i * 0.1, gain: 0.12, at: 0.2 }));
  }
  lost(): void { this.tone({ f: 140, to: 80, type: 'sine', dur: 0.6, gain: 0.4 }); [294, 262, 220].forEach((f, i) => this.tone({ f, dur: 0.4, gain: 0.13, at: 0.1 + i * 0.16 })); }
  won(): void { this.sweep(300, 1500, 1.6, 0.3); [0, 2, 3, 5, 7, 8, 10].forEach((s, i) => this.tone({ f: pitch(s, 392), dur: 1.1, gain: 0.13, at: 0.1 + i * 0.14 })); }
}

export function buzz(ms: number): void {
  try { navigator.vibrate?.(ms); } catch { /* Not allowed here. */ }
}
