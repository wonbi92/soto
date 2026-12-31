import { isExposed, isTag, roomsOf } from './engine';
import type { GameState, Kind, Lit } from './types';

/** Why a game was lost, in facts. The page puts them into words. */
export interface Loss {
  /** What is still up, colour by colour, most of it first. */
  left: { kind: Kind; count: number; rooms: number[] }[];
  /** The colour it failed on: bare tags of it are left, and no talisman. */
  kind: Kind;
  count: number;
  rooms: number[];
  /** Where the talismans of that colour went. */
  spent: { cards: number; rooms: number[]; wasted: number };
  /** Colours that still have talismans, but no bare tag, and the colour that is in front of them. */
  sealed: { kind: Kind; cards: number; by: Kind }[];
  /** Lines (by place in the history) that spent talismans of `kind`. */
  lines: number[];
  weakest: number | null;
}

export const wasted = (line: Lit, kind?: Kind): number => line.links.reduce((n, l) => n + (kind === undefined || l.kind === kind ? l.share - l.peeled : 0), 0);
export const burned = (line: Lit): number => line.links.reduce((n, l) => n + l.burned, 0);
export const peeled = (line: Lit): number => line.links.reduce((n, l) => n + l.peeled, 0);

/** The line that burned the fewest tags for each talisman it cost. Null when there is nothing to compare. */
export function weakestLine(lines: readonly Lit[]): number | null {
  const worth = lines.map((l) => burned(l) / l.links.length);
  const least = Math.min(...worth);
  return lines.length > 1 && least < Math.max(...worth) ? worth.indexOf(least) : null;
}

/** Only for a lost game. Some bare tag is always left there, and no talisman has its colour, or it would not be lost. */
export function explain(s: GameState): Loss {
  const rooms = roomsOf(s.def);
  const sorted = (list: number[]): number[] => [...new Set(list)].sort((a, b) => a - b);
  const kinds = ([0, 1, 2, 3, 4] as Kind[]).flatMap((kind) => {
    const cells = s.tags.flatMap((t, c) => (t === kind ? [c] : []));
    if (!cells.length) return [];
    const lines = s.lines.flatMap((l, i) => (l.links.some((k) => k.kind === kind) ? [i] : []));
    return [{
      kind,
      count: cells.length,
      rooms: sorted(cells.map((c) => rooms[c]!)),
      bare: cells.some((c) => isExposed(s, c)),
      lines,
      spent: {
        cards: lines.reduce((n, i) => n + s.lines[i]!.links.filter((k) => k.kind === kind).length, 0),
        rooms: sorted(lines.map((i) => s.lines[i]!.room)),
        wasted: lines.reduce((n, i) => n + wasted(s.lines[i]!, kind), 0),
      },
    }];
  });
  // Lost share is the most useful thing to hear about; after that, whatever there is most of.
  const main = kinds.filter((k) => k.bare).sort((a, b) => Math.min(b.spent.wasted, b.count) - Math.min(a.spent.wasted, a.count) || b.count - a.count)[0]!;
  return {
    left: kinds.map(({ kind, count, rooms }) => ({ kind, count, rooms })).sort((a, b) => b.count - a.count),
    kind: main.kind,
    count: main.count,
    rooms: main.rooms,
    spent: main.spent,
    lines: main.lines,
    sealed: kinds.flatMap(({ kind }) => {
      const cards = s.tray.filter((t) => t.kind === kind).length;
      if (!cards) return [];
      const inside = new Set(s.tags.flatMap((t, c) => (t === kind ? [rooms[c]!] : [])));
      const front = [0, 0, 0, 0, 0];
      s.tags.forEach((t, c) => isTag(t) && t !== kind && inside.has(rooms[c]!) && isExposed(s, c) && front[t]!++);
      return [{ kind, cards, by: front.indexOf(Math.max(...front)) as Kind }];
    }),
    weakest: weakestLine(s.lines),
  };
}
