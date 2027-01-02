import { newRecord, readTrip, type Record_, type Trip } from '../core';

/** What survives closing the page. Falls back to memory where storage is not allowed. */
export interface Save {
  /** The year being played, or the last finished one. */
  trip: Trip | null;
  /** Whether the village is on screen. */
  away: boolean;
  /** The choice of a new year is on screen. */
  picking: boolean;
  record: Record_;
  sound: boolean;
  /** The old year's chief has been looked at: its button need not call any more. */
  met: boolean;
}
const KEY = 'aekmagi-ahead-1';

export function loadSave(): Save {
  const empty: Save = { trip: null, away: false, picking: false, record: newRecord(), sound: true, met: false };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const save = { ...empty, ...(JSON.parse(raw) as Partial<Save>) };
      return { ...save, trip: save.trip && readTrip(save.trip) };
    }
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
