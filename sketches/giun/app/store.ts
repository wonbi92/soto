import type { Run } from '../core';

/** What survives closing the page. Falls back to memory where storage is not allowed. */
export interface Save {
  run: Run | null;
  sound: boolean;
  /** Tools and natures whose first scene has been shown. */
  seen: string[];
}
const KEY = 'aekmagi-giun-1';

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { run: null, sound: true, seen: [], ...(JSON.parse(raw) as Partial<Save>) };
  } catch {
    // Not allowed here, or not ours.
  }
  return { run: null, sound: true, seen: [] };
}
export function writeSave(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // The copy in memory is all there is.
  }
}
