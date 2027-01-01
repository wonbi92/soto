import type { Keeper, El, Foe, Gift, Run, Table, Thing } from './types';
import { YEARS } from './years';

/** A night that has been reached: the table before its gift, which gift was taken, and the table as it was when the player went on. */
export interface Stop {
  before: Table;
  pick: number;
  after: Table;
}
/** One year on its way. Plain JSON. */
export interface Trip {
  year: number;
  night: number;
  /** The gift of this night has not been taken yet. */
  choosing: boolean;
  run: Run;
  /** One for every night before this one, and one for this one once its gift is taken. */
  past: Stop[];
  done: boolean;
  /** After going back: where the player came from, so that going back costs nothing. Kept until the new way has come as far. */
  ahead?: Trip;
  /** After going back: what was done in this night last time. Taking the same gift again gives that table back. */
  again?: Stop;
}

const isEl = (k: string): k is El => k === 'fire' || k === 'water' || k === 'wind' || k === 'bolt';
export function thingOf(gift: Gift, id = 0): Thing {
  const size = Number(gift.match(/\d/)?.[0] ?? 1);
  const k = gift.replace(/\d/, '') as Thing['tool'] | El;
  return isEl(k!) ? { id, lv: 1, el: k, elv: size } : { id, tool: k!, lv: size, elv: 1 };
}
export const tableOf = ({ things, at, nextId }: Table): Table => ({ things, at, nextId });
export const foeOf = (year: number, night: number): Foe => YEARS[year]!.nights[night]!.foe;
/** The gifts of an offer, added to a table: they lie on the shelf. */
export function receive<T extends Table>(table: T, gifts: readonly Gift[]): T {
  return { ...table, things: [...table.things, ...gifts.map((g, i) => thingOf(g, table.nextId + i))], nextId: table.nextId + gifts.length };
}

export function startYear(year: number, keeper: Keeper): Trip {
  return { year, night: 0, choosing: true, run: { things: [], at: {}, nextId: 1, foe: foeOf(year, 0), keeper }, past: [], done: false };
}
export function choose(trip: Trip, pick: number): Trip | null {
  const offer = YEARS[trip.year]!.nights[trip.night]!.offers[pick];
  if (!offer || !trip.choosing) return null;
  const { again, ahead, ...now } = trip;
  const before = tableOf(trip.run);
  const given = receive(before, offer.gifts);
  // The very first tool is already on the table.
  const first = trip.night === 0 ? { ...given, at: { [given.things.find((t) => t.tool)!.id]: 4 } } : given;
  const after = again?.pick === pick ? again.after : first;
  return { ...now, choosing: false, run: { ...trip.run, ...after }, past: [...trip.past, { before, pick, after }], ...(ahead && (ahead.done || ahead.night > trip.night) ? { ahead } : {}) };
}
/** The stops, with the table of this night as it lies now. */
const stops = (trip: Trip): Stop[] => trip.past.map((s, i) => (i === trip.night ? { ...s, after: tableOf(trip.run) } : s));
/** The night is won: on to the next one, or the year is over. */
export function goOn(trip: Trip): Trip {
  const night = trip.night + 1;
  if (!YEARS[trip.year]!.nights[night]) {
    const { ahead: _, ...now } = trip;
    return { ...now, past: stops(trip), done: true };
  }
  return { ...trip, night, choosing: true, past: stops(trip), run: { ...trip.run, foe: foeOf(trip.year, night) } };
}
/** Whether the player has been in this night, now or before going back. */
export const canVisit = (trip: Trip, night: number): boolean => night < trip.past.length || (!!trip.ahead && night === trip.ahead.night);
/** Back to just before the gift of a night, with the table as it was then; or forward again to where the player came from. */
export function visit(trip: Trip, night: number): Trip | null {
  const stop = stops(trip)[night];
  if (stop && night <= trip.night) {
    const { ahead, again: _, ...here } = trip;
    return {
      year: trip.year, night, choosing: true, done: false, past: stops(trip).slice(0, night), again: stop,
      run: { ...trip.run, ...stop.before, foe: foeOf(trip.year, night) },
      ahead: ahead ?? { ...here, past: stops(trip) },
    };
  }
  return trip.ahead?.night === night ? trip.ahead : null;
}
