import type { Mode } from '../core';

/** What survives closing the page. Falls back to memory where storage is not allowed. */
export interface Save {
  level: number;
  taps: number[];
  cleared: number[];
  mode: Mode;
  /** The next three are kept per mode and level, as in `shape-10`. Losses and the rewind start over once the level is cleared. */
  losses: Record<string, number>;
  rewound: Record<string, boolean>;
  /** The most talismans ever left unplayed. */
  best: Record<string, number>;
  sound: boolean;
  /** The house has been lit once, so the card is on the gate. */
  card: boolean;
}

const KEY = 'aekmagi-fire-2';
/** The version before shapes: same levels cleared, but other layouts and only two modes. */
const OLD = 'aekmagi-fire-1';
export const fresh = (): Save => ({ level: 1, taps: [], cleared: [], mode: 'shape', losses: {}, rewound: {}, best: {}, sound: true, card: false });

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...(JSON.parse(raw) as Partial<Save>) };
    const old = localStorage.getItem(OLD);
    if (old) {
      const { level = 1, cleared = [], sound = true, card = false } = JSON.parse(old) as Partial<Save>;
      return { ...fresh(), level, cleared, sound, card };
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
