import { newRecord, type Keeper, type Record_, type Trip } from '../core';

/** What survives closing the page. Falls back to memory where storage is not allowed. */
export interface Save {
  /** One trip for each year that was begun; a finished one stays, so that its nights can be visited again. */
  trips: Record<number, Trip>;
  /** The year on screen, or null for the village. */
  open: number | null;
  /** The year a keeper is being chosen for. */
  asking: number | null;
  /** The keeper chosen last. */
  keeper: Keeper;
  record: Record_;
  sound: boolean;
  /** Tools, elements and natures whose first scene has been shown, and skills that have been used. */
  seen: string[];
}
const KEY = 'aekmagi-keeper-1';

export function loadSave(): Save {
  const empty: Save = { trips: {}, open: 0, asking: 0, keeper: 'dog', record: newRecord(), sound: true, seen: [] };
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
