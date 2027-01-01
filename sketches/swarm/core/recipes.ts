import { active } from './board';
import { EVO_LIST, EVOS, KINDS } from './specs';
import { stockOf, type Stock } from './solve';
import type { Evo, Kind, Table } from './types';

/** Whether the pieces for it are there, wherever they lie: two of the tool, an element for it, and what stands beside it. */
export const canMake = (s: Stock, evo: Evo): boolean => s[EVOS[evo].tool] >= 2 && EVOS[evo].holds.some((e) => s[e] >= 1) && s[EVOS[evo].beside] >= 1;
/** What one more gift of this kind and size would make possible that is not possible now. */
export const completes = (s: Stock, kind: Kind, size: number): Evo[] => EVO_LIST.filter((e) => !canMake(s, e) && canMake({ ...s, [kind]: s[kind] + 2 ** (size - 1) }, e));

export interface Hint {
  evo: Evo;
  /** It stands on the table; the pieces are there; or one of these gifts would complete it. */
  state: 'on' | 'ready' | 'near' | 'far';
  by: Kind[];
}
/** How far the table is from each evolution. `size`: that of the next gift. */
export function recipes(table: Table, size: number): Hint[] {
  const s = stockOf(table.things);
  const on = active(table).flatMap((a) => a.evo ?? []);
  return EVO_LIST.map((evo) => {
    const by = KINDS.filter((k) => completes(s, k, size).includes(evo));
    return { evo, by, state: on.includes(evo) ? 'on' : canMake(s, evo) ? 'ready' : by.length ? 'near' : 'far' };
  });
}
