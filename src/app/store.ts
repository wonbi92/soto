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
  /** What has been said once and is not said again. */
  told: { goal?: boolean; skip?: boolean };
  sound: boolean;
  /** The house has been lit once, so the card is on the gate. */
  card: boolean;
}

const KEY = 'aekmagi-fire-5';
/** The first two levels have always been the same ones; from the third on they are new. The notebook began with the third version. */
const OLD = ['aekmagi-fire-4', 'aekmagi-fire-3', 'aekmagi-fire-2', 'aekmagi-fire-1'];
const SAME = 2;
export const fresh = (): Save => ({ level: 1, taps: [], slots: 4, gift: false, cleared: [], losses: {}, why: {}, rewound: {}, best: {}, seen: {}, told: {}, sound: true, card: false });

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...(JSON.parse(raw) as Partial<Save>) };
    for (const key of OLD) {
      const old = localStorage.getItem(key);
      if (!old) continue;
      const { level = 1, cleared = [], seen = {}, told = {}, sound = true } = JSON.parse(old) as Partial<Save>;
      return { ...fresh(), level: Math.min(level, SAME + 1), cleared: cleared.filter((n) => n <= SAME), seen, told, sound };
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
