import type { Grid, Kind, Link } from './types';

export const NIGHTS = 7;
export const LANTERNS = 3;
/** How many 액 the door of a lane holds each night. */
export const DOOR = 2;
/** The strength of a common 액, and what a talisman takes off its own colour. Off another colour it takes 1. */
export const OWN = 5;
/** How many blows at their own colour the two talismans of a pair strike to set it off. The first of a night needs only one. */
export const CHARGE = 3;

/** Where each luck reaches besides its own place, as [column, row] steps. */
export const SHAPES: Readonly<Record<Kind, readonly (readonly [number, number])[]>> = {
  0: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  1: [[-1, 0], [1, 0], [-2, 0], [2, 0]],
  2: [[0, -1], [0, 1], [0, -2], [0, 2]],
  3: [[0, -1], [-1, 0], [1, 0], [0, 1]],
  4: [
    [-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [-2, -1], [2, -1], [-2, 0],
    [2, 0], [-2, 1], [2, 1], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2],
  ],
};

const reachOf = (place: number, kind: Kind): number[] => {
  const x = place % 3;
  const y = Math.floor(place / 3);
  return [[0, 0], ...SHAPES[kind]]
    .map(([dx, dy]) => [x + dx!, y + dy!] as const)
    .filter(([cx, cy]) => cx >= 0 && cx < 3 && cy >= 0 && cy < 3)
    .map(([cx, cy]) => cy * 3 + cx)
    .sort((a, b) => a - b);
};
const TABLE = Array.from({ length: 9 }, (_, p) => ([0, 1, 2, 3, 4] as Kind[]).map((k) => reachOf(p, k)));
/** The places a talisman deals with, its own included. */
export const reach = (place: number, kind: Kind): readonly number[] => TABLE[place]![kind]!;

/** Side by side or one above the other. */
export const NEIGHBOURS: readonly (readonly [number, number])[] = [
  [0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [1, 4], [2, 5], [3, 6], [4, 7], [5, 8],
];
export const links = (grid: Grid): Link[] =>
  NEIGHBOURS.flatMap(([a, b]) => {
    const p = grid[a];
    const q = grid[b];
    return p && q ? [{ a, b, kinds: [p.kind, q.kind] as [Kind, Kind] }] : [];
  });
/** A pair is two different lucks; two of the same are a double. */
export const isPair = (link: Link): boolean => link.kinds[0] !== link.kinds[1];
export const pairKey = (kinds: readonly Kind[]): string => [...kinds].sort().join('');
/** Everything a pair sweeps when it goes off: the reach of both. */
export const sweep = (link: Link): number[] =>
  [...new Set([...reach(link.a, link.kinds[0]), ...reach(link.b, link.kinds[1])])].sort((x, y) => x - y);
