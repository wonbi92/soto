/** What survives closing the page. Falls back to memory where storage is not allowed. */
export interface Save {
  level: number;
  /** The lines lit on the level in progress. With the undos and the help it gives the whole state back. */
  lines: { room: number; ids: number[] }[];
  undos: number;
  gift: boolean;
  cleared: number[];
  /** By level; starts over once the level is cleared. */
  losses: Record<string, number>;
  /** The most talismans ever left over, by level. */
  best: Record<string, number>;
  /** How often a fire has been seen, by its lucks: `2` alone, `02` a pair. The pairs are the notebook. */
  seen: Record<string, number>;
  /** What has been said once and is not said again. */
  told: { goal?: boolean; skip?: boolean };
  sound: boolean;
}

const KEY = 'aekmagi-line-1';
/** Another game with the same fires: its notebook and its settings go on, its levels do not. */
const OLD = ['aekmagi-fire-5', 'aekmagi-fire-4', 'aekmagi-fire-3', 'aekmagi-fire-2', 'aekmagi-fire-1'];
export const fresh = (): Save => ({ level: 1, lines: [], undos: 3, gift: false, cleared: [], losses: {}, best: {}, seen: {}, told: {}, sound: true });

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...(JSON.parse(raw) as Partial<Save>) };
    for (const key of OLD) {
      const old = localStorage.getItem(key);
      if (!old) continue;
      const { seen = {}, told = {}, sound = true } = JSON.parse(old) as Partial<Save>;
      return { ...fresh(), seen, told: { skip: told.skip ?? false }, sound };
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
