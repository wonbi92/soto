import { YEARS } from './years';
import { active } from './board';
import { KEEPERS } from './keepers';
import type { El, Keeper, Table, Result, Run, Way } from './types';

/** What lasts between years. Plain JSON. */
export interface Record_ {
  /** By year and keeper: the ways it has been finished, first one first. */
  seals: Record<number, Partial<Record<Keeper, Way[]>>>;
  /** Pairings made so far, as "fire arrow". */
  book: string[];
}
export const newRecord = (): Record_ => ({ seals: {}, book: [] });

/** What the last night was won by: the element whose tools did the most harm, and holding out as well if the 액 was kept away for at least as long again as it needs to come down. */
export function waysOf(run: Run, result: Result): Way[] {
  const sum = new Map<Way, number>();
  // An empty tool that wore a shared element counts for that element.
  const worn = new Map(active(run).map((a) => [a.thing.id, a.thing.el]));
  for (const s of result.shares) {
    const el = worn.get(s.id);
    if (el) sum.set(el, (sum.get(el) ?? 0) + s.harm);
  }
  for (const [el, n] of Object.entries(result.skill?.by ?? {}) as [El, number][]) sum.set(el, (sum.get(el) ?? 0) + n);
  const most = [...sum].filter(([, n]) => n >= 1).sort((a, b) => b[1] - a[1])[0]?.[0];
  const held = result.shares.reduce((s, x) => s + x.bought, result.skill?.bought ?? 0) >= run.foe.far;
  return [...(most ? [most] : []), ...(held || !most ? ['time' as const] : [])];
}
export const sealed = (rec: Record_, year: number, keeper: Keeper): Way[] => rec.seals[year]?.[keeper] ?? [];
export function seal(rec: Record_, year: number, keeper: Keeper, ways: readonly Way[]): Record_ {
  return { ...rec, seals: { ...rec.seals, [year]: { ...rec.seals[year], [keeper]: [...new Set([...sealed(rec, year, keeper), ...ways])] } } };
}
/** The keepers who have finished a year. */
export const finishers = (rec: Record_, year: number): Keeper[] => KEEPERS.filter((k) => sealed(rec, year, k).length);
/** A year opens once the one before it has been finished, by whomever. */
export const isOpen = (rec: Record_, year: number): boolean => !!YEARS[year] && (year === 0 || finishers(rec, year - 1).length > 0);
/** A keeper comes for every year finished; the same year with another keeper counts again. The first is there from the start. */
export const isHere = (rec: Record_, keeper: Keeper): boolean => YEARS.reduce((n, _, y) => n + finishers(rec, y).length, 0) >= KEEPERS.indexOf(keeper);
/** Writes down every pairing that exists on the table or the shelf. */
export function note(rec: Record_, table: Table): Record_ {
  const fresh = table.things.flatMap((t) => (t.tool && t.el ? [`${t.el} ${t.tool}`] : [])).filter((k, i, l) => !rec.book.includes(k) && l.indexOf(k) === i);
  return fresh.length ? { ...rec, book: [...rec.book, ...fresh] } : rec;
}
