import { dice, hands, TOKENS } from './draw';
import type { Kind, Run, Table, Thing } from './types';
import { NIGHTS } from './year';

/** A night that has been reached: the table before anything came out of the pouch, what was taken (the pieces by number, extra gifts after the first), and the table as it was when the player went on. */
export interface Stop {
  before: Table;
  picks: number[];
  after: Table;
}
/** One year on its way. Plain JSON, luck included. */
export interface Trip {
  /** Settles everything that comes out of the pouch this year. */
  seed: number;
  /** The seed of the next fight's critical hits. */
  luck: number;
  night: number;
  /** Something is being taken out of the pouch: tonight's gift, or an extra one after lost fights. */
  choosing: 'gift' | 'extra' | null;
  run: Run;
  /** One for every night before this one, and one for this one once its gift is taken. */
  past: Stop[];
  done: boolean;
  /** Nights whose pouch has been shaken again. It stays so, also after going back. */
  shaken: number[];
  /** Fights lost, by night. */
  lost: Record<number, number>;
  /** After going back: where the player came from, so that going back costs nothing. Kept until the new way has come as far. */
  ahead?: Trip;
  /** After going back: what was done in this night last time. Taking the same gift again gives that table back. */
  again?: Stop;
}
/** An extra gift after so many lost fights in one night; one for each night, no more, so that losing on purpose is not worth it. */
export const RELIEF = 2;

export const thingOf = (kind: Kind, size: number, id = 0): Thing =>
  kind === 'fire' || kind === 'water' || kind === 'wind' || kind === 'bolt' ? { id, lv: 1, el: kind, elv: size } : { id, tool: kind, lv: size, elv: 1 };
export const tableOf = ({ things, at, nextId }: Table): Table => ({ things, at, nextId });
/** Gifts added to a table: they lie on the shelf. */
export function receive<T extends Table>(table: T, kinds: readonly Kind[], size = 1): T {
  return { ...table, things: [...table.things, ...kinds.map((k, i) => thingOf(k, size, table.nextId + i))], nextId: table.nextId + kinds.length };
}
/** The next fight's seed. */
export const nextLuck = (luck: number): number => dice(luck ^ 0x5bd1e995)(2147483647);

export function startYear(seed: number): Trip {
  const { foe, gift } = NIGHTS[0]!;
  const run = receive<Run>({ things: [], at: {}, nextId: 1, foe }, gift);
  // The very first tool is already on the table.
  return { seed, luck: nextLuck(seed), night: 0, choosing: 'gift', run: { ...run, at: { 1: 4 } }, past: [], done: false, shaken: [], lost: {} };
}
/** The pieces that have been taken so far. */
export const gone = (trip: Trip): number[] => trip.past.flatMap((s) => s.picks);
/** What lies in the hand now, piece by piece. */
export function offer(trip: Trip): number[] {
  if (!trip.choosing) return [];
  const all = hands(trip.seed, trip.night, gone(trip));
  return (trip.choosing === 'gift' && trip.shaken.includes(trip.night) && all[1]) || all[0] || [];
}
/** Everything that has been seen of the pouch tonight, whatever became of it. */
export function seen(trip: Trip): Kind[] {
  const all = hands(trip.seed, trip.night, trip.past.slice(0, trip.night).flatMap((s) => s.picks));
  return [...all[0]!, ...((trip.shaken.includes(trip.night) && all[1]) || [])].map((i) => TOKENS[i]!);
}
export const canShake = (trip: Trip): boolean => trip.choosing === 'gift' && !trip.shaken.includes(trip.night);
/** Puts the hand back and draws another one. Once a night, for nothing. */
export const shake = (trip: Trip): Trip | null => (canShake(trip) ? { ...trip, shaken: [...trip.shaken, trip.night] } : null);

export function choose(trip: Trip, pick: number): Trip | null {
  const token = offer(trip)[pick];
  if (token === undefined) return null;
  const { again, ahead, ...now } = trip;
  const before = tableOf(trip.run);
  const given = receive(before, [TOKENS[token]!], NIGHTS[trip.night]!.size);
  if (trip.choosing === 'extra') {
    const stop = trip.past[trip.night]!;
    return { ...now, choosing: null, run: { ...trip.run, ...given }, past: [...trip.past.slice(0, -1), { ...stop, picks: [...stop.picks, token], after: given }], ...(ahead ? { ahead } : {}) };
  }
  const same = again?.picks[0] === token;
  const after = same ? again.after : given;
  return {
    ...now, choosing: null, run: { ...trip.run, ...after }, past: [...trip.past, { before, picks: same ? again.picks : [token], after }],
    ...(ahead && (ahead.done || ahead.night > trip.night) ? { ahead } : {}),
  };
}
/** Whether tonight's extra gift is waiting. */
export const extraWaits = (trip: Trip): boolean =>
  !trip.choosing && !trip.done && (trip.lost[trip.night] ?? 0) >= RELIEF && trip.past[trip.night]!.picks.length === 1 && gone(trip).length < TOKENS.length;
export const openExtra = (trip: Trip): Trip | null => (extraWaits(trip) ? { ...trip, choosing: 'extra' } : null);
/** The fight is over, whichever way: the next one has other luck. */
export const fought = (trip: Trip, won: boolean): Trip => ({ ...trip, luck: nextLuck(trip.luck), lost: won ? trip.lost : { ...trip.lost, [trip.night]: (trip.lost[trip.night] ?? 0) + 1 } });

/** The stops, with the table of this night as it lies now. */
const stops = (trip: Trip): Stop[] => trip.past.map((s, i) => (i === trip.night ? { ...s, after: tableOf(trip.run) } : s));
/** The night is won: on to the next one, with what its day brings, or the year is over. */
export function goOn(trip: Trip): Trip {
  const night = trip.night + 1;
  const next = NIGHTS[night];
  if (!next) {
    const { ahead: _, ...now } = trip;
    return { ...now, past: stops(trip), done: true };
  }
  return { ...trip, night, choosing: 'gift', past: stops(trip), run: { ...receive(trip.run, next.gift), foe: next.foe } };
}
/** Whether the player has been in this night, now or before going back. */
export const canVisit = (trip: Trip, night: number): boolean => night < trip.past.length || (!!trip.ahead && night === trip.ahead.night);
/** Back to just before the draw of a night, with the table as it was then and the same draw; or forward again to where the player came from. */
export function visit(trip: Trip, night: number): Trip | null {
  const stop = stops(trip)[night];
  const { shaken, luck } = trip;
  const lost = { ...trip.ahead?.lost, ...trip.lost };
  if (stop && night <= trip.night) {
    const { ahead, again: _, ...here } = trip;
    return {
      seed: trip.seed, luck, night, choosing: 'gift', done: false, past: stops(trip).slice(0, night), again: stop, shaken, lost,
      run: { ...stop.before, foe: NIGHTS[night]!.foe },
      ahead: ahead ?? { ...here, past: stops(trip) },
    };
  }
  return trip.ahead?.night === night ? { ...trip.ahead, luck, lost, shaken: [...new Set([...trip.ahead.shaken, ...shaken])] } : null;
}
