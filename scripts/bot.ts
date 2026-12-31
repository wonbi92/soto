/** Players that try a level, and what they tell about it. */
import type { Talisman } from '../src/core';
import { act, did, reach, type Board, type Room } from './fast';

type Pick = (n: number) => number;
export interface Play { won: boolean; lines: { room: number; line: Talisman[]; burned: number }[]; left: number }
interface Game { board: Board; tags: Int8Array[]; tray: Talisman[] }
type Chooser = (g: Game, rooms: number[], pick: Pick) => { room: number; line: Talisman[] };

const clear = (tags: Int8Array): boolean => tags.every((t) => t < 0);

export function play(board: Board, choose: Chooser, pick: Pick): Play {
  const g: Game = { board, tags: board.rooms.map((r) => r.start.slice()), tray: [...board.tray] };
  const lines: Play['lines'] = [];
  for (;;) {
    const rooms = board.rooms.flatMap((r, i) => (g.tray.some((t) => reach(r, g.tags[i]!, t.kind)) ? [i] : []));
    if (!rooms.length) break;
    const { room, line } = choose(g, rooms, pick);
    let left = -1;
    let burned = 0;
    for (const t of line) {
      act(board.rooms[room]!, g.tags[room]!, t.kind, t.share, left);
      burned += did.burned;
      left = t.kind;
    }
    g.tray = g.tray.filter((t) => !line.includes(t));
    lines.push({ room, line, burned });
  }
  return { won: g.tags.every(clear), lines, left: g.tags.reduce((n, t) => n + t.filter((k) => k >= 0).length, 0) };
}

/** A line of up to `size`, each talisman drawn from those that would find something to take off at their turn. */
function grow(g: Game, room: number, size: number, pick: Pick, fits: (line: Talisman[], t: Talisman) => boolean = () => true): Talisman[] {
  const r: Room = g.board.rooms[room]!;
  const tags = g.tags[room]!.slice();
  const line: Talisman[] = [];
  while (line.length < size) {
    const some = g.tray.filter((t) => !line.includes(t) && fits(line, t) && reach(r, tags, t.kind));
    if (!some.length) break;
    const t = some[pick(some.length)]!;
    act(r, tags, t.kind, t.share, line.length ? line.at(-1)!.kind : -1);
    line.push(t);
  }
  return line;
}

/** Any room, any length, any talismans that do something. */
export const random: Chooser = (g, rooms, pick) => {
  const room = rooms[pick(rooms.length)]!;
  return { room, line: grow(g, room, 1 + pick(4), pick) };
};
/** Bot A: as long as it goes, whatever the colours. */
export const longest: Chooser = (g, rooms, pick) => {
  const room = rooms[pick(rooms.length)]!;
  return { room, line: grow(g, room, 4, pick) };
};
/** Never mixes: one, or two of the same colour. */
export const plain: Chooser = (g, rooms, pick) => {
  const room = rooms[pick(rooms.length)]!;
  return { room, line: grow(g, room, 1 + pick(2), pick, (line, t) => !line[0] || line[0].kind === t.kind) };
};

/** Every different line that can be lit whole in a room, with the tags it burns and peels. */
export function every(g: Game, room: number, size: number, see: (line: Talisman[], burned: number, peeled: number) => void, same = false): void {
  const r = g.board.rooms[room]!;
  const grown = (tags: Int8Array, line: Talisman[], burned: number, peeled: number): void => {
    const tried = new Set<number>();
    for (const t of g.tray) {
      if (line.includes(t) || tried.has(t.kind * 100 + t.share) || (same && line.length && line[0]!.kind !== t.kind)) continue;
      tried.add(t.kind * 100 + t.share);
      const after = tags.slice();
      if (!act(r, after, t.kind, t.share, line.length ? line.at(-1)!.kind : -1)) continue;
      const next = [...line, t];
      const b = burned + did.burned;
      const p = peeled + did.peeled;
      see(next, b, p);
      if (next.length < size) grown(after, next, b, p);
    }
  };
  grown(g.tags[room]!, [], 0, 0);
}
const best = (size: number, same: boolean, score: (line: Talisman[], burned: number, peeled: number) => number): Chooser => (g, rooms, pick) => {
  const room = rooms[pick(rooms.length)]!;
  let top = -Infinity;
  let lines: Talisman[][] = [];
  every(g, room, size, (line, burned, peeled) => {
    const s = score(line, burned, peeled);
    if (s > top) {
      top = s;
      lines = [];
    }
    if (s === top) lines.push(line);
  }, same);
  return { room, line: lines[pick(lines.length)]! };
};
/** Bot B: of all lines, the one that burns most in the room. */
export const burner = best(4, false, (_, burned) => burned);
/** The same, but never mixing. */
export const plainBurner = best(2, true, (_, burned) => burned);
/** The best line of two, always. */
export const pairs = best(2, false, (_, burned) => burned);

/** What the pairs that can be lit whole in a fresh room burn: best, middle, worst, and what the best is. */
export function spread(board: Board, room: number): { best: number; median: number; worst: number; line: Talisman[] } {
  const g: Game = { board, tags: board.rooms.map((r) => r.start), tray: board.tray };
  const all: { burned: number; line: Talisman[] }[] = [];
  every(g, room, 2, (line, burned) => line.length === 2 && all.push({ burned, line }));
  all.sort((a, b) => b.burned - a.burned);
  if (!all.length) return { best: 0, median: 0, worst: 0, line: [] };
  return { best: all[0]!.burned, median: all[Math.floor(all.length / 2)]!.burned, worst: all.at(-1)!.burned, line: all[0]!.line };
}

/** A plan as a set: which lines in which room. The order of lines within a room stays, the order of the rooms does not. */
export const planKey = (p: Play): string =>
  [...p.lines.map((l) => l.room).filter((r, i, a) => a.indexOf(r) === i)].sort((a, b) => a - b)
    .map((r) => `${r}=${p.lines.filter((l) => l.room === r).map((l) => l.line.map((t) => `${t.kind}${t.share}`).join('')).join('/')}`).join(' ');

/** Whether any way of playing at all can lose the level: every line that can be lit, tried once per situation. Null when there are too many situations. */
export function losable(board: Board, most = 400_000): boolean | null {
  const seen = new Set<string>();
  const kinds = [...new Set(board.tray.map((t) => t.kind * 100 + t.share))];
  let many = false;
  /** `on` is the room of the line being laid, `n` how long it is, `left` its last colour. */
  const lost = (tags: Int8Array[], tray: number[], on: number, n: number, left: number): boolean => {
    const key = `${tags.map((t) => t.join('')).join('|')} ${tray} ${on} ${n} ${left}`;
    if (seen.has(key)) return false;
    if (seen.size > most) return !(many = true);
    seen.add(key);
    let moved = false;
    for (const [i, count] of tray.entries()) {
      if (!count) continue;
      const kind = Math.floor(kinds[i]! / 100);
      const rest = tray.map((x, k) => (k === i ? x - 1 : x));
      for (const [r, room] of board.rooms.entries()) {
        if (!reach(room, tags[r]!, kind)) continue;
        moved = true;
        for (const fire of r === on && n < 4 && left >= 0 ? [false, true] : [false]) {
          const after = tags.map((t, k) => (k === r ? t.slice() : t));
          act(room, after[r]!, kind, kinds[i]! % 100, fire ? left : -1);
          if (lost(after, rest, r, fire ? n + 1 : 1, kind)) return true;
        }
      }
    }
    return !moved && !tags.every(clear);
  };
  const found = lost(board.rooms.map((r) => r.start), kinds.map((k) => board.tray.filter((t) => t.kind * 100 + t.share === k).length), -1, 0, -1);
  return found || (many ? null : false);
}
