import type { Game } from '../core/types';

/** What survives closing the page. Falls back to memory where storage is not allowed. */
export interface Save { seed: number; game: Game | null; sound: boolean; told: Record<string, boolean> }
const KEY = 'aekmagi-beans-1';
/** The first night is chosen: easy to read, lost by most careless builds. */
export const FIRST_SEED = 39;
let memory = '';

export function load(): Save {
  let raw: string | null = memory;
  try { raw = localStorage.getItem(KEY); } catch { /* Not allowed here. */ }
  try { if (raw) return { ...fresh(), ...(JSON.parse(raw) as Partial<Save>) }; } catch { /* Not ours. */ }
  return fresh();
}
const fresh = (): Save => ({ seed: FIRST_SEED, game: null, sound: true, told: {} });
export function store(save: Save): void {
  memory = JSON.stringify(save);
  try { localStorage.setItem(KEY, memory); } catch { /* The copy in memory is all there is. */ }
}
