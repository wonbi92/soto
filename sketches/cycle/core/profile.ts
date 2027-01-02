import { discover } from './found';
import { startYear, taken, type Trip } from './trip';
import type { Tool } from './types';
import { OPENS, YEAR_IDS, type Year, type YearId } from './year';

/** What lasts from year to year. Plain JSON. Nothing in it makes anything stronger: it only says what may be met. */
export interface Profile {
  /** Tools that have been opened. Before a year begins the player chooses which of them come along. */
  tools: Tool[];
  /** Entries of the 도감 that have been found (see found.ts). */
  found: string[];
  /** Years finished, on the first lap and on the second. */
  finished: YearId[];
  finishedHeavy: YearId[];
  /** Whether the second lap, 매운 바퀴, is open. */
  heavy: boolean;
}
export const newProfile = (): Profile => ({ tools: [], found: [], finished: [], finishedHeavy: [], heavy: false });

/** A year can be begun once the one before it has been finished on the same lap; the second lap once the first is done. */
export function isOpen(profile: Profile, { id, lap }: Year): boolean {
  const at = YEAR_IDS.indexOf(id);
  const done = lap ? profile.finishedHeavy : profile.finished;
  return at >= 0 && (!lap || profile.heavy) && (at === 0 || done.includes(YEAR_IDS[at - 1]!));
}
/** Every year that can be begun now, finished ones too: those can be played again with everything that is open. */
export const openYears = (profile: Profile): Year[] => ([0, 1] as const).flatMap((lap) => YEAR_IDS.map((id) => ({ id, lap }))).filter((y) => isOpen(profile, y));
/** The next one that has not been finished yet, or null when there is none. */
export const nextYear = (profile: Profile): Year | null => openYears(profile).find(({ id, lap }) => !(lap ? profile.finishedHeavy : profile.finished).includes(id)) ?? null;
/**
 * Begins a year, or null if it is still locked or something is to come along that has not been opened.
 * `bring`: the opened tools that the player takes along, all of them if nothing is said. Only these change what lies in the pouch, so that opening a tool never takes the old pouch away.
 */
export function beginYear(profile: Profile, year: Year, seed: number, bring: readonly Tool[] = profile.tools): Trip | null {
  if (!isOpen(profile, year) || bring.some((t) => !profile.tools.includes(t))) return null;
  return startYear(seed, year, profile.tools.filter((t) => bring.includes(t)));
}

/** What finishing a year brought. */
export interface Ending {
  profile: Profile;
  /** The tool that can come along from now on, if this opened one. */
  tool: Tool | null;
  /** The second lap opened just now. */
  heavy: boolean;
  found: string[];
}
/** A finished year is written down. What it opens is certain, comes once, and is the same for everybody. */
export function endYear(profile: Profile, trip: Trip): Ending | null {
  if (!trip.done || !isOpen(profile, trip.year)) return null;
  const { id, lap } = trip.year;
  const opens = OPENS[id];
  const tool = opens && !profile.tools.includes(opens) ? opens : null;
  const heavy = !profile.heavy && id === YEAR_IDS.at(-1);
  const found = discover(profile.found, { type: 'year', year: trip.year, taken: taken(trip) });
  const list = lap ? 'finishedHeavy' : 'finished';
  return {
    tool, heavy, found,
    profile: {
      ...profile, tools: tool ? [...profile.tools, tool] : profile.tools, heavy: profile.heavy || heavy, found: [...profile.found, ...found],
      [list]: profile[list].includes(id) ? profile[list] : [...profile[list], id],
    },
  };
}
