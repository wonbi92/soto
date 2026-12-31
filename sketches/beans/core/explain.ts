import { COLS, DEEP } from './game';
import { sideKey } from './specs';
import type { Aek, Game, Key, Luck, Shape } from './types';

export interface Bar { key: Key; worn: number; cleared: number; throws: number; least: boolean }
/** Why the 액 that got in was not stopped, the first of these that is true. */
export type Why =
  | { why: 'missed' } // no bean ever touched it
  | { why: 'colour'; luck: Luck } // nothing on the house carried its luck
  | { why: 'far'; key: Key } // the right luck was there, but hardly reached it
  | { why: 'thick'; shape: Shape }; // it was worn, but there was too much of it
export interface Loss { cols: number[]; luck: Luck; reason: Why }

/** What every talisman or pair did over the run, in the order they were hung. */
export function tally(g: Game): Bar[] {
  const bars = Object.entries(g.tally).map(([key, t]) => ({ key, ...t, least: false }));
  const judged = bars.filter((b) => b.key !== '' && b.throws > 0);
  if (judged.length > 1) judged.reduce((a, b) => (b.worn / b.throws < a.worn / a.throws ? b : a)).least = true;
  return bars.sort((a, b) => b.worn - a.worn);
}

export function loss(g: Game): Loss | null {
  if (g.phase !== 'lost') return null;
  const a = g.grid.slice(COLS * DEEP).filter((t): t is Aek => t !== null).reduce((x, y) => (y.hp > x.hp ? y : x));
  const held = [sideKey(g.slots, 0), sideKey(g.slots, 1)];
  const got = Object.values(a.got).reduce((x, y) => x + y, 0);
  const own = held.filter((k) => k.includes(String(a.luck)));
  const byOwn = own.reduce((s, k) => s + (a.got[k] ?? 0), 0);
  const reason: Why = got === 0 ? { why: 'missed' }
    : !own.length ? { why: 'colour', luck: a.luck }
    : byOwn < got / 2 ? { why: 'far', key: own[0]! }
    : { why: 'thick', shape: a.shape };
  return { cols: g.reached, luck: a.luck, reason };
}
