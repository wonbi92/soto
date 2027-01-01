import { newRecord, type Record_, type Trip } from '../core';

/** What survives closing the page. Falls back to memory where storage is not allowed. */
export interface Save {
  /** The year being played, or the last finished one. */
  trip: Trip | null;
  /** Whether the village is on screen. */
  away: boolean;
  record: Record_;
  sound: boolean;
}
const KEY = 'aekmagi-swarm-1';

export function loadSave(): Save {
  const empty: Save = { trip: null, away: false, record: newRecord(), sound: true };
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
