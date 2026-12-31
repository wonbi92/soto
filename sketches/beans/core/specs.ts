import type { Effect, Key, Luck, Slots } from './types';

/** How the beans of one pair of slots fly. */
export interface Spec {
  count: number;
  r: number;
  power: number;
  straight?: boolean;
  jumps?: number;
  /** What a hit sets off, and how many times per bean. */
  effect?: Effect;
  charges?: number;
}

const PLAIN: Spec = { count: 7, r: 0.1, power: 1 };
export const SPECS: Readonly<Record<Key, Spec>> = {
  '': PLAIN,
  // One talisman
  '0': { ...PLAIN, effect: 'spark', charges: 2 },
  '1': { ...PLAIN, effect: 'split', charges: 1 },
  '2': { ...PLAIN, straight: true },
  '3': { ...PLAIN, count: 6, jumps: 1, effect: 'jump' },
  '4': { ...PLAIN, effect: 'ring', charges: 1 },
  // The same one twice: more of the same
  '00': { ...PLAIN, effect: 'spark', charges: 4 },
  '11': { ...PLAIN, effect: 'split', charges: 2 },
  '22': { ...PLAIN, count: 11, straight: true },
  '33': { ...PLAIN, count: 6, jumps: 2, effect: 'jump' },
  '44': { ...PLAIN, effect: 'ring', charges: 2 },
  // Pairs
  '01': { count: 1, r: 0.4, power: 11, jumps: 2 },
  '02': { ...PLAIN, effect: 'home', charges: 7 },
  '03': { ...PLAIN, effect: 'chain', charges: 2 },
  '04': { ...PLAIN, effect: 'burst', charges: 1 },
  '12': { ...PLAIN, effect: 'cross', charges: 1 },
  '13': { ...PLAIN, effect: 'vine', charges: 1 },
  '14': { ...PLAIN, effect: 'bolt', charges: 1 },
  '23': { ...PLAIN, straight: true, effect: 'grow', charges: 99 },
  '24': { ...PLAIN, straight: true, effect: 'top', charges: 1 },
  '34': { ...PLAIN, count: 4, jumps: 2, effect: 'ring', charges: 1 },
};

export const keyOf = (a: Luck | null | undefined, b: Luck | null | undefined): Key =>
  [a, b].filter((k) => k !== null && k !== undefined).sort().join('');
export const sideKey = (slots: Slots, side: 0 | 1): Key => keyOf(slots[side * 2], slots[side * 2 + 1]);
export const isPair = (key: Key): boolean => key.length === 2 && key[0] !== key[1];
