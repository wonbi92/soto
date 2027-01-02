import { dice, hands, tokensOf } from './draw';
import type { Foe, Kind, Run, Table, Thing, Tool } from './types';
import { allPieces, CALL, foeOn, LAST_NIGHT, NIGHTS, outBy, type Year } from './year';

/** A night that has been reached: the table before anything came out of the pouch, what was taken (the gift, by its number in the pouch), and the table as it was when the player went on. */
export interface Stop {
  before: Table;
  picks: number[];
  after: Table;
  /** The extra thing that was lent for this night. It goes back into the pouch when the night is over. */
  loan?: number;
  /** The pieces of the year's chief that were beaten this night. */
  took?: number[];
}
/** One year on its way. Plain JSON, luck included. */
export interface Trip {
  /** Settles everything that comes out of the pouch this year. */
  seed: number;
  /** Which year it is, from its first night to its last. */
  year: Year;
  /** The opened tools that the player brought along; they settle what the pouch holds. */
  tools: Tool[];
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
  /** The pieces called over for the next fight. */
  call: number[];
  /** Nights on which a call was lost. It stays so for the whole year, whichever way the player comes to that night again: nothing more can be called there, and nothing counts as taken there. */
  spent: number[];
  /** Fights lost against a night's own crowd, by night. */
  lost: Record<number, number>;
  /** After going back: where the player came from, so that going back costs nothing. Kept until the new way has come as far. */
  ahead?: Trip;
  /** After going back: what was done in this night last time. Taking the same gift again gives that table back. */
  again?: Stop;
}
/** After so many lost fights in one night something extra is lent, for this night only: once a night. Because it goes back in the morning, losing on purpose brings nothing that lasts. */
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

/** A year begins. Which ones may be begun is the profile's business (see profile.ts). */
export function startYear(seed: number, year: Year = { id: 'rat', lap: 0 }, tools: readonly Tool[] = []): Trip {
  const run = receive<Run>({ things: [], at: {}, nextId: 1, foe: foeOn(year, 0, allPieces(year)) }, NIGHTS[0]!.gift);
  // The very first tool is already on the table.
  return { seed, year, tools: [...tools], luck: nextLuck(seed), night: 0, choosing: 'gift', run: { ...run, at: { 1: 4 } }, past: [], done: false, shaken: [], call: [], spent: [], lost: {} };
}
/** What is out of the pouch now: everything that was taken, and what is lent for tonight. */
export const gone = (trip: Trip): number[] => trip.past.flatMap((s, i) => (i === trip.night && s.loan !== undefined ? [...s.picks, s.loan] : s.picks));
/** Everything that lay in the pouch when the year began. */
export const tokens = (trip: Trip): readonly Kind[] => tokensOf(trip.tools);
/** What lies in the hand now, piece by piece. */
export function offer(trip: Trip): number[] {
  if (!trip.choosing) return [];
  const all = hands(trip.seed, trip.night, gone(trip), tokens(trip));
  return (trip.choosing === 'gift' && trip.shaken.includes(trip.night) && all[1]) || all[0] || [];
}
/** Everything that has been seen of the pouch tonight, whatever became of it. */
export function seen(trip: Trip): Kind[] {
  const all = hands(trip.seed, trip.night, trip.past.slice(0, trip.night).flatMap((s) => s.picks), tokens(trip));
  return [...all[0]!, ...((trip.shaken.includes(trip.night) && all[1]) || [])].map((i) => tokens(trip)[i]!);
}
export const canShake = (trip: Trip): boolean => trip.choosing === 'gift' && !trip.shaken.includes(trip.night);
/** Puts the hand back and draws another one. Once a night, for nothing. */
export const shake = (trip: Trip): Trip | null => (canShake(trip) ? { ...trip, shaken: [...trip.shaken, trip.night] } : null);

export function choose(trip: Trip, pick: number): Trip | null {
  const token = offer(trip)[pick];
  if (token === undefined) return null;
  const { again, ahead, ...now } = trip;
  const before = tableOf(trip.run);
  const given = receive(before, [tokens(trip)[token]!], NIGHTS[trip.night]!.size);
  if (trip.choosing === 'extra') {
    const stop = trip.past[trip.night]!;
    return facing({ ...now, choosing: null, call: [], run: { ...trip.run, ...given }, past: [...trip.past.slice(0, -1), { ...stop, loan: token, after: given }], ...(ahead ? { ahead } : {}) });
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
  !trip.choosing && !trip.done && (trip.lost[trip.night] ?? 0) >= RELIEF && trip.past[trip.night]!.loan === undefined && gone(trip).length < tokens(trip).length;
export const openExtra = (trip: Trip): Trip | null => (extraWaits(trip) ? { ...trip, choosing: 'extra' } : null);

/** Takes so much of a kind away again: what lies as it came first, the shelf before the table; if it has been merged, the bigger thing shrinks. */
export function giveBack<T extends Table>(table: T, kind: Kind, size: number): T {
  let need = 2 ** (size - 1);
  let things = [...table.things];
  const at = { ...table.at };
  let { nextId } = table;
  while (need > 0) {
    const has = things.flatMap((t) => (t.tool === kind ? [{ t, w: 2 ** (t.lv - 1) }] : t.el === kind ? [{ t, w: 2 ** (t.elv - 1) }] : []));
    if (!has.length) break;
    // The one that fits best: as big as what is owed, or the biggest smaller one, or the smallest bigger one; lying on the shelf before standing on the table, alone before in a tool.
    const rank = ({ t, w }: (typeof has)[number]): number => (w === need ? 0 : w < need ? 100 - w * 10 : 200 + w * 10) + (at[t.id] === undefined ? 0 : 2) + (t.tool && t.el ? 1 : 0);
    const { t, w } = has.reduce((a, b) => (rank(b) < rank(a) ? b : a));
    const isTool = t.tool === kind;
    if (w > need) {
      // Half of it comes off and lies on the shelf for the next round.
      things = things.map((x) => (x === t ? (isTool ? { ...t, lv: t.lv - 1 } : { ...t, elv: t.elv - 1 }) : x));
      things.push(isTool ? { id: nextId++, tool: t.tool!, lv: t.lv - 1, elv: 1 } : { id: nextId++, el: t.el!, lv: 1, elv: t.elv - 1 });
      continue;
    }
    need -= w;
    if (isTool && t.el) {
      // The element it held stays where it was.
      things = things.map((x) => (x === t ? { id: t.id, el: t.el!, lv: 1, elv: t.elv } : x));
    } else if (!isTool && t.tool) things = things.map((x) => (x === t ? { id: t.id, tool: t.tool!, lv: t.lv, elv: 1 } : x));
    else {
      things = things.filter((x) => x !== t);
      delete at[t.id];
    }
  }
  return { ...table, things, at, nextId };
}
/** The table without what was lent for tonight. */
function returned(trip: Trip): Run {
  const loan = trip.past[trip.night]?.loan;
  return loan === undefined ? trip.run : giveBack(trip.run, tokens(trip)[loan]!, NIGHTS[trip.night]!.size);
}

// ---------- the pieces of the year's chief ----------
/** The pieces that are off the chief, in the order in which they were beaten. */
export const taken = (trip: Trip): number[] => trip.past.flatMap((s, night) => (trip.spent.includes(night) ? [] : s.took ?? []));
/** The pieces that are still on it. */
export function left(trip: Trip): number[] {
  const off = taken(trip);
  return allPieces(trip.year).filter((i) => !off.includes(i));
}
/** Those of them that have come out by tonight and can be called. */
export function waiting(trip: Trip): number[] {
  const out = outBy(trip.year, trip.night);
  return left(trip).filter((p) => out.includes(p));
}
/** Why nothing can be called now, or null if something can. */
export function callBlock(trip: Trip): 'last' | 'lost' | 'extra' | 'none' | null {
  if (trip.night >= LAST_NIGHT) return 'last';
  if (trip.spent.includes(trip.night)) return 'lost';
  // The extra gift is there to get through the night, not to take more off the chief with it.
  if (trip.past[trip.night]?.loan !== undefined) return 'extra';
  return trip.choosing || trip.done || trip.past[trip.night]?.took || !waiting(trip).length ? 'none' : null;
}
/** The pieces that come over in the next fight. */
export const called = (trip: Trip): number[] => (callBlock(trip) ? [] : trip.call);
/** Who comes tonight, as things stand. */
export const tonight = (trip: Trip): Foe => foeOn(trip.year, trip.night, left(trip), called(trip));
/** The same trip with the crowd it really has to face. */
export const facing = (trip: Trip): Trip => ({ ...trip, run: { ...trip.run, foe: tonight(trip) } });
/** Calls a piece over, or sends it back. */
export function call(trip: Trip, piece: number): Trip | null {
  if (callBlock(trip) || !waiting(trip).includes(piece)) return null;
  const on = trip.call.includes(piece);
  if (!on && trip.call.length >= CALL) return null;
  return facing({ ...trip, call: on ? trip.call.filter((p) => p !== piece) : [...trip.call, piece] });
}
/** A fight begins: the next one has other luck, also if this one is left in the middle, and a call that is left in the middle is a lost one. */
export const begin = (trip: Trip): Trip => ({ ...trip, luck: nextLuck(trip.luck), call: [], spent: called(trip).length ? [...trip.spent, trip.night] : trip.spent });
/** The fight is over, whichever way. `pieces`: those that had been called over. If it is won they are off the chief; if not they are back on it, and the night's own crowd is still to be beaten. */
export function fought(trip: Trip, won: boolean, pieces: readonly number[] = []): Trip {
  const next = { ...trip, luck: nextLuck(trip.luck) };
  if (!pieces.length) return won ? next : { ...next, lost: { ...trip.lost, [trip.night]: (trip.lost[trip.night] ?? 0) + 1 } };
  const spent = trip.spent.filter((n) => n !== trip.night);
  return facing(won ? { ...next, call: [], spent, past: trip.past.map((s, i) => (i === trip.night ? { ...s, took: [...pieces] } : s)) } : { ...next, call: [], spent: [...spent, trip.night] });
}

/** The stops, with the table of this night as it lies now, without what was lent. */
const stops = (trip: Trip): Stop[] => trip.past.map((s, i) => (i === trip.night ? { ...s, after: tableOf(returned(trip)) } : s));
/** The night is won: on to the next one, with what its day brings, or the year is over. */
export function goOn(trip: Trip): Trip {
  const night = trip.night + 1;
  const next = NIGHTS[night];
  if (!next) {
    const { ahead: _, ...now } = trip;
    return { ...now, run: returned(trip), past: stops(trip), call: [], done: true };
  }
  return facing({ ...trip, night, choosing: 'gift', past: stops(trip), call: [], run: receive(returned(trip), next.gift) });
}
/** Whether the player has been in this night, now or before going back. */
export const canVisit = (trip: Trip, night: number): boolean => night < trip.past.length || (!!trip.ahead && night === trip.ahead.night);
/**
 * Back to just before the draw of a night, with the table as it was then and the same draw; or forward again to where the player came from.
 * Pieces beaten on that night or later are on the chief again and have to be beaten anew. Nights on which a call was lost stay so, both ways.
 */
export function visit(trip: Trip, night: number): Trip | null {
  const stop = stops(trip)[night];
  const { shaken, luck, spent } = trip;
  const lost = { ...trip.ahead?.lost, ...trip.lost };
  if (stop && night <= trip.night) {
    const { ahead, again: _, ...here } = trip;
    return facing({
      seed: trip.seed, year: trip.year, tools: trip.tools, luck, night, choosing: 'gift', done: false, past: stops(trip).slice(0, night), again: stop, shaken, spent, call: [], lost,
      run: { ...stop.before, foe: trip.run.foe },
      ahead: ahead ?? { ...here, past: stops(trip) },
    });
  }
  return trip.ahead?.night === night ? facing({ ...trip.ahead, luck, lost, spent, call: [], shaken: [...new Set([...trip.ahead.shaken, ...shaken])] }) : null;
}
