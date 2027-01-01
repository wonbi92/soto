import { SIDE, SLOTS } from './specs';
import type { Keeper } from './types';

const ALL = Array.from({ length: SLOTS }, (_, i) => i);
const apart = (a: number, b: number): [number, number] => [Math.abs((a % SIDE) - (b % SIDE)), Math.abs(Math.floor(a / SIDE) - Math.floor(b / SIDE))];
/** The plain table: up, down, left, right. */
export const beside = (a: number, b: number): boolean => apart(a, b)[0] + apart(a, b)[1] === 1;
const MIDDLE = 4;

interface Spec {
  /** Whether two different dishes count as neighbours. */
  linked: (a: number, b: number) => boolean;
  /** Whether an empty tool on `taker` wears the element that lies on `giver`. */
  lends?: (giver: number, taker: number) => boolean;
  /** Two equal tools side by side both count as a size bigger. */
  packs?: true;
}
/**
 * The table as each keeper sees it. The dog: everything around, corners too, and equal tools side by side grow. The magpie: a row is one team and shares its elements; rows have
 * nothing to do with each other. The tiger: everything is linked to the middle dish and to nothing else, and the middle shares its element with all.
 */
const SPECS: Record<Keeper | 'plain', Spec> = {
  plain: { linked: beside },
  dog: { linked: (a, b) => Math.max(...apart(a, b)) === 1, packs: true },
  magpie: { linked: (a, b) => apart(a, b)[1] === 0, lends: () => true },
  tiger: { linked: (a, b) => a === MIDDLE || b === MIDDLE, lends: (giver) => giver === MIDDLE },
};
export const KEEPERS: readonly Keeper[] = ['dog', 'magpie', 'tiger'];
const map = <T>(make: (s: Spec) => T): Record<Keeper | 'plain', T> => ({ plain: make(SPECS.plain), dog: make(SPECS.dog), magpie: make(SPECS.magpie), tiger: make(SPECS.tiger) });
const NEAR = map((s) => ALL.map((a) => ALL.filter((b) => a !== b && s.linked(a, b))));
const LEND = map((s) => ALL.map((a) => ALL.filter((b) => a !== b && s.linked(a, b) && s.lends?.(b, a))));
/** The dishes linked to this one. */
export const near = (keeper: Keeper | undefined, slot: number): readonly number[] => NEAR[keeper ?? 'plain'][slot]!;
/** The dishes whose element an empty tool on this one wears. */
export const lenders = (keeper: Keeper | undefined, slot: number): readonly number[] => LEND[keeper ?? 'plain'][slot]!;
export const packs = (keeper: Keeper | undefined): boolean => !!SPECS[keeper ?? 'plain'].packs;
/** Every pair of linked dishes, the lower number first. */
const PATHS = map((s) => ALL.flatMap((a) => ALL.filter((b) => a < b && s.linked(a, b)).map((b): [number, number] => [a, b])));
export const paths = (keeper?: Keeper): readonly (readonly [number, number])[] => PATHS[keeper ?? 'plain'];

/** The dog drives the 액 back by this part of the way it has come. */
export const BARK = 1 / 2;
/** The magpie calls once, twice or three times: more often the nearer the 액 is. */
export const CALLS = 3;
/** Tenths of a second between two calls. */
export const CALL_GAP = 2;
/** Tenths of a second during which everything hurts twice as much after the tiger's roar. */
export const ROAR = 25;
export const callsAt = (dist: number): number => Math.max(1, Math.min(CALLS, CALLS - Math.floor(dist * CALLS - 1e-9)));
