import { newProfile, newRecord, type Profile, type Record_, type Trip } from '../core';

/** What survives closing the page. Falls back to memory where storage is not allowed. */
export interface Save {
  /** The year being played, or the last finished one. */
  trip: Trip | null;
  /** Whether the village is on screen. */
  away: boolean;
  /** What the old pages keep: pairings and the ways a year was finished. */
  record: Record_;
  /** What lasts from year to year. */
  profile: Profile;
  sound: boolean;
  /** The old year's chief has been looked at: its button need not call any more. */
  met: boolean;
}
const KEY = 'aekmagi-cycle-1';

export function loadSave(): Save {
  const empty: Save = { trip: null, away: false, record: newRecord(), profile: newProfile(), sound: true, met: false };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...empty, ...(JSON.parse(raw) as Partial<Save>) };
  } catch {
    // Not allowed here, or not ours.
  }
  return empty;
}
export function writeSave(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // The copy in memory is all there is.
  }
}
