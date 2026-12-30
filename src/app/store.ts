import type { Loss } from '../core';

/** What survives closing the page. Falls back to memory where storage is not allowed. */
export interface Save {
  level: number;
  taps: number[];
  /** The help the level in progress was opened with; with the taps it gives the whole state back. */
  slots: number;
  gift: boolean;
  cleared: number[];
  /** By level. Losses, the last loss and the rewind start over once the level is cleared. */
  losses: Record<string, number>;
  why: Record<string, Loss>;
  rewound: Record<string, boolean>;
  /** The most talismans ever left unplayed, by level. */
  best: Record<string, number>;
  /** How often a fire has been seen, by its lucks: `2` alone, `02` a pair. The pairs are the notebook. */
  seen: Record<string, number>;
  sound: boolean;
  /** The house has been lit once, so the card is on the gate. */
  card: boolean;
}

const KEY = 'aekmagi-fire-3';
/** Before fire was needed to win. The first three levels are still the same ones; from the fourth on they are new. */
const OLD = ['aekmagi-fire-2', 'aekmagi-fire-1'];
const SAME = 3;
export const fresh = (): Save => ({ level: 1, taps: [], slots: 4, gift: false, cleared: [], losses: {}, why: {}, rewound: {}, best: {}, seen: {}, sound: true, card: false });

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...(JSON.parse(raw) as Partial<Save>) };
    for (const key of OLD) {
      const old = localStorage.getItem(key);
      if (!old) continue;
      const { level = 1, cleared = [], sound = true } = JSON.parse(old) as Partial<Save>;
      return { ...fresh(), level: Math.min(level, SAME + 1), cleared: cleared.filter((n) => n <= SAME), sound };
    }
  } catch {
    // Not allowed here, or not ours.
  }
  return fresh();
}
export function writeSave(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // The copy in memory is all there is.
  }
}
