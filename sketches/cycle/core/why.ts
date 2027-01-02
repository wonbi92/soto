import { active } from './board';
import { dice, inside } from './draw';
import { crowd, fight, type Terms } from './fight';
import { KINDS, MOST, TOOLS } from './specs';
import { layOut, planOf, Search, stockOf } from './solve';
import { gone, left, seen, type Trip } from './trip';
import type { Active, Foe, Kind, Pack, Result, Run, Tool, Who } from './types';
import { CALL, foeOn, LAST_NIGHT, NIGHTS, outBy } from './year';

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
  return { who: result.at ?? (result.left.chief ? 'chief' : result.left.piece ? 'piece' : result.left.thick ? 'thick' : 'small'), tool: best.tool, won: best.won };
}
/** What the rule of the year did to this very fight. Counted from the fight itself, not guessed. */
export type Ruled =
  /** Most hits on the hard ones landed only half. `won`: had they landed in full, this fight would have been won. */
  | { type: 'hard'; hits: number; halved: number; won: boolean }
  /** So many of the small ones that came all at once stood at the roof together. `gust`: which one, from 1; `acted`: how often the tools that hurt had moved since it came. */
  | { type: 'gust'; gust: number; n: number; left: number; acted: number };
/** The parts of a crowd that come all at once. */
export const gustsOf = (foe: Foe): Pack[] => (foe.gust ? foe.packs.filter((p) => p.who === 'small' && p.n > 1 && p.gap <= 0.5) : []);
export function ruled(run: Run, result: Result, terms: Terms): Ruled | null {
  const all = crowd(run.foe);
  const { beats, steps, time, at } = fight(run, { ...terms, log: true });
  const crew = new Map(active(run).map((a) => [a.thing.id, a]));
  if (at === 'small') {
    // The latest gust that has somebody at the door.
    const foremost = (from: number, n: number): number => all.filter((u) => u.who === 'small' && u.from >= from && u.from < from + n * 0.5 && (steps[time]?.at[u.i] ?? -1) === 0).length;
    const gusts = gustsOf(run.foe);
    const k = gusts.findLastIndex((p) => foremost(p.from, p.n) > 0);
    const own = gusts[k];
    // One or two stragglers are no gust any more.
    const left = own ? all.filter((u) => u.who === 'small' && u.from >= own.from && u.from < own.from + own.n * 0.5 && steps[time]!.hp[u.i]! > 0).length : 0;
    if (own && left * 3 >= own.n) return { type: 'gust', gust: k + 1, n: own.n, left, acted: beats.filter((b) => b.type === 'act' && b.t > own.from && (TOOLS[crew.get(b.id)!.thing.tool!].hits || crew.get(b.id)!.extra)).length };
  }
  const hard = new Set(all.filter((u) => u.hide).map((u) => u.i));
  if (!hard.size) return null;
  const blows = beats.flatMap((b) => (b.type === 'act' ? b.blows : [])).filter((b) => hard.has(b.u) && (b.n > 0 || b.lit));
  const halved = blows.filter((b) => !b.crit).length;
  const won = !result.won && fight({ ...run, foe: { ...run.foe, packs: run.foe.packs.map(({ hide: _, ...p }) => p) } }, terms).won;
  return halved && (won || halved * 2 >= blows.length) ? { type: 'hard', hits: blows.length, halved, won } : null;
}
/** What a lost night came down to. Every one of these has been played out, not guessed. */
export type Verdict =
  /** Without the pieces that were called this very table wins at least half its fights. `without`: how often. `less`: so many of the same pieces it would have carried, so often. */
  | { type: 'call'; pieces: number; without: number; less?: { n: number; odds: number } }
  /** On the last night: the table with which an earlier night was left would have carried one more of the pieces that are still on the chief. */
  | { type: 'carried'; night: number; piece: number; odds: number }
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

/** The most of these pieces, fewer than all, that the table carries at least seven times out of ten. */
function fewer(trip: Trip, run: Run, pieces: readonly number[]): { less?: { n: number; odds: number } } {
  const on = left(trip);
  for (let n = pieces.length - 1; n > 0; n--) {
    const sets = n === 1 ? pieces.map((p) => [p]) : pieces.map((_, i) => pieces.filter((_, k) => k !== i));
    const best = Math.max(...sets.map((set) => odds({ ...run, foe: foeOn(trip.year, trip.night, on, set) })));
    if (best >= 0.7) return { less: { n, odds: best } };
  }
  return {};
}
/** The latest night on which the table, as it lay when the player went on, would have carried one more piece at least eight times out of ten. */
function carried(trip: Trip): Verdict | null {
  const on = left(trip);
  for (let night = LAST_NIGHT - 1; night >= 0; night--) {
    const stop = trip.past[night];
    const took = stop?.took ?? [];
    // Where a call was lost, or something was lent, nothing more could be called.
    if (!stop || trip.spent.includes(night) || stop.loan !== undefined || took.length >= CALL) continue;
    const all = on.filter((p) => outBy(trip.year, night).includes(p)).map((piece) => ({ piece, odds: odds({ ...stop.after, foe: foeOn(trip.year, night, on, [...took, piece]) }) }));
    const best = all.reduce((a, b) => (b.odds > a.odds ? b : a), { piece: -1, odds: 0 });
    if (best.odds >= 0.8) return { type: 'carried', night, ...best };
  }
  return null;
}

/**
 * Looks for what would have won, a little at a time: take the next value until it is done. First the table as it is, then the same things laid out otherwise, then one gift more of each kind.
 * `luck` is the seed of the lost fight, `run` the table with the crowd as it was met, `pieces` those of that crowd that had been called over.
 */
export function* judge(trip: Trip, run: Run, luck: number, used: boolean, pieces: readonly number[] = []): Generator<undefined, Verdict> {
  const bare = fight(run, { luck });
  if (!used) for (let t = Math.max(1, bare.time - 3); t > 0; t -= 3) {
    if (fight(run, { luck, skillAt: t }).won) return { type: 'bark' };
    if (bare.time - t > 60) break;
  }
  if (odds(run) >= 0.5) return { type: 'luck' };
  yield;
  const foe = foeOn(trip.year, trip.night, left(trip));
  if (pieces.length) {
    run = { ...run, foe };
    const without = odds(run);
    if (without >= 0.5) return { type: 'call', pieces: pieces.length, without, ...fewer(trip, run, pieces) };
  }
  const stock = stockOf(run.things);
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
  const more = trip.night === LAST_NIGHT && carried(trip);
  if (more) return more;
  yield;
  const shown = seen(trip);
  const bag = inside(gone(trip), trip.tools);
  const amount = 2 ** (NIGHTS[trip.night]!.size - 1);
  const kinds = KINDS.filter((k) => bag[k] > 0);
  for (const kind of [...kinds.filter((k) => shown.includes(k)), ...kinds.filter((k) => !shown.includes(k))]) {
    const found = yield* look({ ...stock, [kind]: stock[kind] + amount }, 500, 12);
    if (found) return shown.includes(kind) ? { type: 'passed', kind, run: found } : { type: 'draw', kind, left: bag[kind], run: found };
  }
  return { type: 'none' };
}
