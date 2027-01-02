import { active } from './board';
import { CARRY, CRIT, FINE, TOOLS, TOUCH } from './specs';
import type { Active, Result, Table } from './types';

/** How long one descent lasts, for turning what happens once into something per second. */
export const DESCENT = 50;
/** What one thing does as it stands: the numbers on its plates, and its part of the totals. */
export interface Power {
  id: number;
  /** Harm of one action to one 액, and how many get it. */
  hit: number;
  reach: number;
  /** Tenths of a second one action (or one hold) buys. */
  gain: number;
  /** Percent by which it hurries its neighbours. */
  help: number;
  /** Harm per second to one target, and to all it can reach together. Critical hits count with their average. */
  one: number;
  many: number;
  /** Tenths of a second bought while the foremost one comes down once. */
  time: number;
  out: boolean;
}
const tenth = (n: number): number => Math.round(n * 10) / 10;

export function power(a: Active): Power {
  const { tool, el, id } = a.thing;
  const p: Power = { id, hit: 0, reach: 1, gain: 0, help: 0, one: 0, many: 0, time: 0, out: a.out };
  if (!tool) return p;
  const spec = TOOLS[tool];
  const times = tool === 'kite' ? Math.floor(a.n / TOUCH) : 1;
  const sure = el === 'fire' ? a.extra * times : 0;
  const dicey = (spec.hits ? a.n : 0) + (el === 'bolt' ? a.extra * times : 0);
  p.hit = sure + dicey;
  p.reach = spec.reach;
  if (tool === 'fan' || tool === 'kite' || tool === 'sieve') p.gain = a.n;
  if (tool === 'bell') p.help = a.n;
  if (el === 'water' && tool !== 'kite') p.gain += a.extra;
  let one = sure + dicey * (1 + (a.crit / 100) * (CRIT.times - 1));
  let many = one * spec.reach;
  // The fire that leaps on counts for the one it leaps to; the flight of the kite for those it can touch.
  if (a.evo === 'bonfire') many += sure;
  if (a.evo === 'carry') {
    one += CARRY[a.thing.lv - 1]!;
    many += CARRY[a.thing.lv - 1]! * spec.reach;
  }
  if (a.evo === 'fine') many += one * (FINE - 1);
  const per = 10 / (a.every || DESCENT);
  p.one = tenth(one * per);
  p.many = tenth(many * per);
  // A sieve keeps one of them back, not everybody: it counts for half.
  p.time = tenth(p.gain * (a.every ? DESCENT / a.every : 1) * (tool === 'sieve' ? 0.5 : 1));
  return p;
}
export interface Totals {
  one: number;
  many: number;
  time: number;
  each: Power[];
}
/** The strength of the table: the sum of its things with their neighbours, whoever comes. No fight is played. */
export function totals(run: Table): Totals {
  const each = active(run).map(power);
  const sum = (f: (p: Power) => number): number => tenth(each.reduce((s, p) => s + f(p), 0));
  return { one: sum((p) => p.one), many: sum((p) => p.many), time: sum((p) => p.time), each };
}

export interface Took {
  id: number;
  harm: number;
  kills: number;
  bought: number;
  crits: number;
  /** Actions its neighbours would not have had without it (bells). */
  helped: number;
}
/** What each tool did in a fight. */
export function tally(run: Table, result: Result): Took[] {
  const crew = active(run);
  const alone = new Map(active(run, false).map((a) => [a.thing.id, a.every]));
  return result.shares.map((s) => ({
    ...s,
    helped: crew.reduce((n, a) => (a.bells.includes(s.id) ? n + (Math.floor(result.time / a.every) - Math.floor(result.time / alone.get(a.thing.id)!)) / a.bells.length : n), 0),
  }));
}
