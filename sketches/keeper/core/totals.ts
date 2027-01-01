import { active } from './board';
import { DOUSE, SHELL, TOOLS, TOUCH } from './specs';
import type { Active, Foe, Result, Run } from './types';

/** Why an element counts for nothing: water beside the fire, or the 액's own nature. `roof`: a kite holds an 액 that has already arrived, so slowing it buys nothing. */
export type Zero = 'out' | 'burning' | 'icy' | 'roof';
/** What one thing does as it stands: the numbers on its plates, and its part of the totals. */
export interface Power {
  id: number;
  /** Harm of one action (of a kite: of one whole hold). */
  hit: number;
  /** Tenths of a second one action (or one hold) buys. */
  gain: number;
  /** Percent by which it hurries its neighbours. */
  help: number;
  /** Harm per second. */
  harm: number;
  /** Tenths of a second bought while the 액 comes down once. */
  time: number;
  zero?: Zero;
  /** Its hits are too small for a shell and it has no lightning. */
  bounces: boolean;
}
const tenth = (n: number): number => Math.round(n * 10) / 10;

export function power(a: Active, foe: Foe): Power {
  const { tool, el, id } = a.thing;
  const out: Power = { id, hit: 0, gain: 0, help: 0, harm: 0, time: 0, bounces: false };
  if (a.out) out.zero = 'out';
  if (!tool) return out;
  const spec = TOOLS[tool];
  const times = tool === 'kite' ? Math.floor(a.n / TOUCH) : 1;
  out.hit = spec.hits * a.n;
  if (tool === 'fan' || tool === 'kite') out.gain = a.n;
  if (tool === 'bell') out.help = a.n;
  if (el === 'bolt') out.hit += a.extra * times;
  if (el === 'fire' && !a.out) {
    if (foe.burning) out.zero = 'burning';
    else out.hit += a.extra * times * (foe.icy ? 2 : 1);
  }
  if (el === 'water') {
    if (foe.icy) out.zero = 'icy';
    else {
      if (foe.burning) out.hit += a.extra * times * DOUSE;
      if (tool !== 'kite' || a.ice) out.gain += a.extra * times;
      else if (!foe.burning) out.zero = 'roof';
    }
  }
  out.bounces = !!foe.shell && spec.hits > 0 && a.n < SHELL && el !== 'bolt';
  // A kite works once in a descent, everything else again and again.
  out.harm = tenth((out.hit * 10) / (a.every || foe.far));
  out.time = tenth(out.gain * (a.every ? foe.far / a.every : 1));
  return out;
}

export interface Totals {
  /** Harm per second. */
  harm: number;
  /** Tenths of a second bought while the 액 comes down once. */
  time: number;
  each: Power[];
}
/** The strength of the table: the sum of its things, with neighbours and the 액's nature, but without its layers and without the clock. No fight is played. */
export function totals(run: Run): Totals {
  const { foe } = run;
  const each = active(run).map((a) => power(a, foe));
  return { harm: tenth(each.reduce((s, p) => s + p.harm, 0)), time: tenth(each.reduce((s, p) => s + p.time, 0)), each };
}

export interface Took {
  id: number;
  harm: number;
  /** Tenths of a second the 액 really lost through it. */
  bought: number;
  /** Actions its neighbours would not have had without it (bells). */
  helped: number;
}
/** The same two figures as a fight turned out, with what each tool did. */
export function tally(run: Run, result: Result): { harm: number; time: number; each: Took[]; skill?: { harm: number; bought: number } } {
  const crew = active(run);
  const alone = new Map(active(run, { bells: true }).map((a) => [a.thing.id, a.every]));
  const each = result.shares.map((s): Took => ({
    id: s.id,
    harm: Math.floor(s.harm),
    bought: s.bought,
    helped: crew.reduce((n, a) => {
      if (!a.bells.includes(s.id)) return n;
      return n + (Math.floor(result.time / a.every) - Math.floor(result.time / alone.get(a.thing.id)!)) / a.bells.length;
    }, 0),
  }));
  const { harm = 0, bought = 0 } = result.skill ?? {};
  return {
    harm: tenth(((each.reduce((s, x) => s + x.harm, 0) + harm) * 10) / Math.max(1, result.time)), time: each.reduce((s, x) => s + x.bought, 0) + bought, each,
    ...(result.skill ? { skill: { harm, bought } } : {}),
  };
}
