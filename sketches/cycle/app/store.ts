import { active, facing, isOpen, newProfile, offer, recipes, tokens, TOOL_KINDS, YEAR_IDS, type Profile, type Tool, type Trip, type Year, type YearId } from '../core';

/** A year that has just been finished, until its page has been left. */
export interface Ended {
  year: Year;
  /** The tool it opened, and whether it opened the second lap. */
  tool: Tool | null;
  heavy: boolean;
  /** How many entries of the 도감 were found in the course of it. */
  news: number;
}
/** What survives closing the page. Falls back to memory where storage is not allowed. */
export interface Save {
  /** The year being played. */
  trip: Trip | null;
  ended: Ended | null;
  /** Whether the choice of years is on screen. */
  away: boolean;
  /** What lasts from year to year. */
  profile: Profile;
  /** How many entries had been found when the year began. */
  had: number;
  /** Entries that have been found but not yet looked at. */
  fresh: string[];
  sound: boolean;
  /** The year's chief has been looked at: its button need not call any more. */
  met: boolean;
}
export const KEY = 'aekmagi-cycle-1';
export const newSave = (): Save => ({ trip: null, ended: null, away: true, profile: newProfile(), had: 0, fresh: [], sound: true, met: false });

const words = (x: unknown): string[] => {
  if (!Array.isArray(x) || x.some((w) => typeof w !== 'string')) throw new Error('not a list of words');
  return [...new Set(x as string[])];
};
function readProfile(x: Profile): Profile {
  const ids = (l: unknown): YearId[] => YEAR_IDS.filter((y) => words(l).includes(y));
  return { tools: TOOL_KINDS.filter((t) => words(x.tools).includes(t)), found: words(x.found), finished: ids(x.finished), finishedHeavy: ids(x.finishedHeavy), heavy: x.heavy === true };
}
/** A year that the rules can go on with: everything that a page asks of it is asked here once. */
function readTrip({ ahead: before, ...trip }: Trip, profile: Profile): Trip | null {
  if (trip.done || !isOpen(profile, trip.year) || trip.tools.some((t) => !profile.tools.includes(t))) return null;
  const ahead = before ? attempt(() => readTrip(before, profile), null) : null;
  const out = facing(trip);
  offer(out);
  active(out.run);
  recipes(out.run, 1);
  for (const s of trip.past) if (!Array.isArray(s.before.things) || s.picks.some((p) => !tokens(trip)[p])) return null;
  const numbers = [trip.seed, trip.luck, trip.night, trip.run.nextId];
  return numbers.every(Number.isSafeInteger) && [trip.shaken, trip.call, trip.spent].every(Array.isArray) && trip.past.length === trip.night + (trip.choosing === 'gift' ? 0 : 1) && typeof trip.lost === 'object' && trip.lost ? { ...out, ...(ahead ? { ahead } : {}) } : null;
}
const attempt = <T>(read: () => T, or: T): T => {
  try {
    return read();
  } catch {
    return or;
  }
};
/** Reads what was saved. What cannot be read, or comes from an older version, is left out: a year that does not fit begins anew, a profile that does not fit is a new one. */
export function readSave(raw: string | null): Save {
  const empty = newSave();
  const x = attempt(() => JSON.parse(raw ?? 'null') as Partial<Save> | null, null);
  if (!x || typeof x !== 'object') return empty;
  const profile = attempt(() => readProfile(x.profile!), null);
  if (!profile) return { ...empty, sound: x.sound !== false };
  const trip = attempt(() => (x.trip ? readTrip(x.trip, profile) : null), null);
  const ended = attempt(() => (x.ended && YEAR_IDS.includes(x.ended.year.id) && Number.isFinite(x.ended.news) && (x.ended.tool === null || TOOL_KINDS.includes(x.ended.tool)) ? x.ended : null), null);
  return {
    trip, ended, profile,
    away: !trip || x.away === true,
    had: Number.isFinite(x.had) ? x.had! : profile.found.length,
    fresh: attempt(() => words(x.fresh).filter((id) => profile.found.includes(id)), []),
    sound: x.sound !== false,
    met: x.met === true,
  };
}
export function loadSave(): Save {
  return readSave(attempt(() => localStorage.getItem(KEY), null));
}
export function writeSave(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // The copy in memory is all there is.
  }
}
