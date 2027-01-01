import { active } from './board';
import type { El, Evo, Result, Run, Way } from './types';

/** What lasts between years. Plain JSON. */
export interface Record_ {
  /** The ways a year has been finished, first one first. */
  seals: Way[];
  /** Years finished. */
  years: number;
  /** Pairings made so far, as "fire arrow". */
  book: string[];
  /** Evolutions seen at work. */
  evos: Evo[];
}
export const newRecord = (): Record_ => ({ seals: [], years: 0, book: [], evos: [] });
export const WAYS: readonly Way[] = ['fire', 'water', 'wind', 'bolt', 'time'];
/** Holding out counts from this many tenths of a second on. */
export const HELD = 50;

/** What the last night was won by: the element whose tools did the most harm, and holding out as well if the foremost ones were kept away long enough. */
export function waysOf(run: Run, result: Result): Way[] {
  const sum = new Map<El, number>();
  for (const a of active(run)) {
    const { el, id } = a.thing;
    const harm = result.shares.find((s) => s.id === id)?.harm ?? 0;
    if (el && harm) sum.set(el, (sum.get(el) ?? 0) + harm);
  }
  const most = [...sum].sort((a, b) => b[1] - a[1])[0]?.[0];
  const held = result.shares.reduce((s, x) => s + x.bought, result.skill?.bought ?? 0) >= HELD;
  return [...(most ? [most] : []), ...(held || !most ? ['time' as const] : [])];
}
export const seal = (rec: Record_, ways: readonly Way[]): Record_ => ({ ...rec, years: rec.years + 1, seals: [...new Set([...rec.seals, ...ways])] });
/** Writes down every pairing that exists on the table or the shelf. */
export function note(rec: Record_, run: Run): Record_ {
  const book = [...new Set([...rec.book, ...run.things.flatMap((t) => (t.tool && t.el ? [`${t.el} ${t.tool}`] : []))])];
  return book.length > rec.book.length ? { ...rec, book } : rec;
}
