/** The rules once more, without events and copies, for trying lines by the million. tests/rules.test.ts holds it against the real ones. */
import { burnCells, neighbours, parseTray, roomsOf, type Kind, type LevelDef, type Talisman } from '../src/core';

export interface Room {
  start: Int8Array;
  size: number;
  near: number[][];
  /** Bare from the start. */
  open: boolean[];
  row: number[];
  col: number[];
  /** By own kind * 5 + left neighbour's kind, by cell. */
  burn: number[][][];
}

export class Board {
  readonly rooms: Room[];
  readonly tray: Talisman[];
  constructor(readonly def: LevelDef) {
    this.tray = parseTray(def.tray);
    const cols = def.rows[0]!.length;
    const text = def.rows.join('');
    const of = roomsOf(def);
    this.rooms = Array.from({ length: Math.max(...of) + 1 }, (_, r) => {
      const cells = [...text].flatMap((_, c) => (of[c] === r ? [c] : []));
      const local = new Map(cells.map((c, i) => [c, i]));
      const inside = (list: number[]) => list.flatMap((c) => (local.has(c) ? [local.get(c)!] : []));
      return {
        start: Int8Array.from(cells, (c) => Number(text[c])),
        size: cells.length,
        near: cells.map((c) => inside(neighbours(c, cols, text.length))),
        open: cells.map((c) => {
          const n = neighbours(c, cols, text.length);
          return n.length < 4 || n.some((m) => text[m] === '.');
        }),
        row: cells.map((c) => Math.floor(c / cols)),
        col: cells.map((c) => c % cols),
        burn: Array.from({ length: 25 }, (_, k) => cells.map((c) => inside(burnCells(c, [Math.floor(k / 5) as Kind, (k % 5) as Kind], cols, text.length)))),
      };
    });
  }
}

export const bare = (r: Room, tags: Int8Array, c: number): boolean => {
  if (r.open[c]) return true;
  for (const n of r.near[c]!) if (tags[n]! < 0) return true;
  return false;
};
export const reach = (r: Room, tags: Int8Array, kind: number): boolean => {
  for (let c = 0; c < r.size; c++) if (tags[c] === kind && bare(r, tags, c)) return true;
  return false;
};

/** Peeled and burned by the last call of `act`. */
export const did = { peeled: 0, burned: 0 };
/** One talisman acts; `left` is the kind of the one before it, -1 for none. False when it finds nothing. */
export function act(r: Room, tags: Int8Array, kind: number, share: number, left: number): boolean {
  did.peeled = did.burned = 0;
  const burn = left < 0 ? null : r.burn[kind * 5 + left]!;
  let last = -1;
  while (did.peeled < share) {
    let best = -1;
    let score = Infinity;
    for (let c = 0; c < r.size; c++) {
      if (tags[c] !== kind || !bare(r, tags, c)) continue;
      const far = last < 0 ? -r.row[c]! : (r.row[c]! - r.row[last]!) ** 2 + (r.col[c]! - r.col[last]!) ** 2;
      if (far < score) {
        score = far;
        best = c;
      }
    }
    if (best < 0) break;
    tags[best] = -1;
    did.peeled++;
    if (burn)
      for (const n of burn[best]!)
        if (tags[n]! >= 0) {
          tags[n] = -1;
          did.burned++;
        }
    last = best;
  }
  return did.peeled > 0;
}
