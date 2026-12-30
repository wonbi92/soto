/** What survives closing the page. Falls back to memory where storage is not allowed. */
export interface Save {
  level: number;
  taps: number[];
  rewound: boolean;
  cleared: number[];
  /** Losses per level since it was last cleared, by mode: `on-10`, `off-10`. */
  losses: Record<string, number>;
  fire: boolean;
  sound: boolean;
  /** The house has been lit once, so the card is on the gate. */
  card: boolean;
}

const KEY = 'aekmagi-fire-1';
export const fresh = (): Save => ({ level: 1, taps: [], rewound: false, cleared: [], losses: {}, fire: true, sound: true, card: false });

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...(JSON.parse(raw) as Partial<Save>) };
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
