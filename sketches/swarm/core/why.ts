import { active } from './board';
import { dice, inside } from './draw';
import { fight, type Terms } from './fight';
import { KINDS, MOST } from './specs';
import { layOut, planOf, Search, stockOf } from './solve';
import { gone, seen, type Trip } from './trip';
import type { Active, Kind, Result, Run, Tool, Who } from './types';
import { NIGHTS } from './year';

/** A fight in which the dog is used, if it is needed, a moment before the door is reached. */
export function barked(run: Run, luck: number | undefined, late = 5): boolean {
  const bare = fight(run, { luck });
  return bare.won || fight(run, { luck, skillAt: Math.max(1, bare.time - late) }).won;
}
/** How often a table wins, with the dog, over so many fights that differ only by their luck. */
export function odds(run: Run, late = 5, times = 20): number {
  const roll = dice(4711);
  let n = 0;
  for (let k = 0; k < times; k++) if (barked(run, roll(1 << 30), late)) n++;
  return n / times;
}

/** What one more tool beside the table would have changed most in this very fight. */
export interface Lack {
  /** Who was not stopped. */
  who: Who;
  tool: Tool;
  /** With it the fight would have been won. */
  won: boolean;
}
const HELPERS: readonly Tool[] = ['arrow', 'salt', 'fan', 'kite'];
export function lacking(run: Run, result: Result, terms: Terms): Lack {
  const size = Math.max(1, ...run.things.filter((t) => t.tool && run.at[t.id] !== undefined).map((t) => t.lv));
  const tried = HELPERS.map((tool) => {
    const [a] = active({ things: [{ id: -1, tool, lv: Math.min(MOST, size), elv: 1 }], at: { [-1]: 4 }, nextId: 0 }) as [Active];
    const r = fight(run, { ...terms, extra: [a] });
    return { tool, won: r.won, part: r.part };
  });
  const best = tried.reduce((a, b) => (b.part < a.part - 1e-9 ? b : a));
  return { who: result.at ?? (result.left.chief ? 'chief' : result.left.thick ? 'thick' : 'small'), tool: best.tool, won: best.won };
}
/** What a lost night came down to. Every one of these has been played out, not guessed. */
export type Verdict =
  /** The dog, used at the right moment, would have won this very fight. */
  | { type: 'bark' }
  /** The table is good enough; this time the critical hits did not come. */
  | { type: 'luck' }
  /** Another table out of the same things wins. */
  | { type: 'table'; run: Run }
  /** With this kind, which was in the hand tonight and not taken, there is a table that wins. */
  | { type: 'passed'; kind: Kind; run: Run }
  /** The same with a kind that did not come tonight and is still in the pouch. */
  | { type: 'draw'; kind: Kind; left: number; run: Run }
  /** Nothing was found. That proves nothing, and nothing is said. */
  | { type: 'none' };

/**
 * Looks for what would have won, a little at a time: take the next value until it is done. First the table as it is, then the same things laid out otherwise, then one gift more of each kind.
 * `luck` is the seed of the lost fight.
 */
export function* judge(trip: Trip, run: Run, luck: number, used: boolean): Generator<undefined, Verdict> {
  const bare = fight(run, { luck });
  if (!used) for (let t = Math.max(1, bare.time - 3); t > 0; t -= 3) {
    if (fight(run, { luck, skillAt: t }).won) return { type: 'bark' };
    if (bare.time - t > 60) break;
  }
  if (odds(run) >= 0.5) return { type: 'luck' };
  yield;
  const stock = stockOf(run.things);
  const { foe } = NIGHTS[trip.night]!;
  const look = function* (s: typeof stock, tries: number, seed: number): Generator<undefined, Run | null> {
    // A little healthier crowd than the real one, so that what is found does not hang on luck.
    for (const start of [planOf(run), undefined]) {
      const search = new Search(s, foe, seed, start, 1.06);
      for (let n = 0; n < tries; n += 25) {
        if (search.step(25) && odds(search.table) >= 0.8) return layOut(search.best, foe);
        if (search.won) break;
        yield;
      }
    }
    return null;
  };
  const other = yield* look(stock, 1200, 11);
  if (other) return { type: 'table', run: other };
  const shown = seen(trip);
  const bag = inside(gone(trip));
  const amount = 2 ** (NIGHTS[trip.night]!.size - 1);
  const kinds = KINDS.filter((k) => bag[k] > 0);
  for (const kind of [...kinds.filter((k) => shown.includes(k)), ...kinds.filter((k) => !shown.includes(k))]) {
    const found = yield* look({ ...stock, [kind]: stock[kind] + amount }, 500, 12);
    if (found) return shown.includes(kind) ? { type: 'passed', kind, run: found } : { type: 'draw', kind, left: bag[kind], run: found };
  }
  return { type: 'none' };
}
