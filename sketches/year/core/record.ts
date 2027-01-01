import { YEARS } from './years';
import type { Table, Result, Run, Way } from './types';

/** What lasts between years. Plain JSON. */
export interface Record_ {
  /** By year: the ways it has been finished, first one first. */
  seals: Record<number, Way[]>;
  /** Pairings made so far, as "fire arrow". */
  book: string[];
}
export const newRecord = (): Record_ => ({ seals: {}, book: [] });

/** What the last night was won by: the element whose tools did the most harm, and holding out as well if the 액 was kept away for at least as long again as it needs to come down. */
export function waysOf(run: Run, result: Result): Way[] {
  const sum = new Map<Way, number>();
  for (const s of result.shares) {
    const el = run.things.find((t) => t.id === s.id)?.el;
    if (el) sum.set(el, (sum.get(el) ?? 0) + s.harm);
  }
  const most = [...sum].filter(([, n]) => n >= 1).sort((a, b) => b[1] - a[1])[0]?.[0];
  const held = result.shares.reduce((s, x) => s + x.bought, 0) >= run.foe.far;
  return [...(most ? [most] : []), ...(held || !most ? ['time' as const] : [])];
}
export const sealed = (rec: Record_, year: number): Way[] => rec.seals[year] ?? [];
export function seal(rec: Record_, year: number, ways: readonly Way[]): Record_ {
  return { ...rec, seals: { ...rec.seals, [year]: [...new Set([...sealed(rec, year), ...ways])] } };
}
/** A year opens once the one before it has been finished. */
export const isOpen = (rec: Record_, year: number): boolean => !!YEARS[year] && (year === 0 || sealed(rec, year - 1).length > 0);
/** Writes down every pairing that exists on the table or the shelf. */
export function note(rec: Record_, table: Table): Record_ {
  const fresh = table.things.flatMap((t) => (t.tool && t.el ? [`${t.el} ${t.tool}`] : [])).filter((k, i, l) => !rec.book.includes(k) && l.indexOf(k) === i);
  return fresh.length ? { ...rec, book: [...rec.book, ...fresh] } : rec;
}
