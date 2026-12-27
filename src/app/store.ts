import type { Action, GameState, Rules } from '../core';

const SAVE_VERSION = 1;
const SAVE_KEY = 'soto.save';
const PREFS_KEY = 'soto.prefs';

/** A game in progress (or just ended). */
export interface Save {
  version: number;
  nightId: string;
  rulesOverride: Partial<Rules>;
  actions: Action[];
  state: GameState;
}

/** Settings that outlive a game. */
export interface Prefs {
  rules: Partial<Rules>;
  helpSeen: boolean;
  cleared: string[];
}

/** What the host keeps for us across a page update. */
export interface Snapshot {
  save?: Save | null;
  prefs?: Prefs;
}

function read(key: string): unknown {
  try {
    const text = localStorage.getItem(key);
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // No storage here: the copy in memory is all there is.
  }
}

function usable(value: unknown): Save | null {
  const save = value as Save | null;
  return save?.version === SAVE_VERSION && save.state?.night && Array.isArray(save.actions) ? save : null;
}

/** Saved game and settings: kept in memory, mirrored to localStorage when that works. */
export class Store {
  save: Save | null;
  prefs: Prefs;

  constructor(snapshot: Snapshot) {
    this.save = usable(snapshot.save) ?? usable(read(SAVE_KEY));
    const prefs = snapshot.prefs ?? (read(PREFS_KEY) as Partial<Prefs> | null);
    this.prefs = { rules: {}, helpSeen: false, cleared: [], ...prefs };
  }

  setSave(save: Omit<Save, 'version'> | null): void {
    this.save = save && { version: SAVE_VERSION, ...save };
    write(SAVE_KEY, this.save);
  }

  setPrefs(change: Partial<Prefs>): void {
    this.prefs = { ...this.prefs, ...change };
    write(PREFS_KEY, this.prefs);
  }

  snapshot(): Snapshot {
    return { save: this.save, prefs: this.prefs };
  }
}

/** Whether two JSON values are equal, whatever the order of their keys. */
export function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  const [x, y] = [a, b] as Record<string, unknown>[];
  const keys = Object.keys(x);
  return (
    Array.isArray(a) === Array.isArray(b) &&
    keys.length === Object.keys(y).length &&
    keys.every((key) => key in y && sameJson(x[key], y[key]))
  );
}
