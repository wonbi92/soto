import type { GameState, Piece } from './types';

type Board = Pick<GameState, 'cells' | 'width'>;

/** The places next to `cell` that are on the board: left, right, up, down. */
export function sides({ cells, width }: Board, cell: number): number[] {
  const col = cell % width;
  return [col > 0 ? cell - 1 : -1, col < width - 1 ? cell + 1 : -1, cell - width, cell + width].filter((c) => c >= 0 && c < cells.length);
}
/** The places round `cell` and itself: a square of nine, or for `reach` 2 a disc of twenty-one. */
export function around({ cells, width }: Board, cell: number, reach = 1): number[] {
  const out: number[] = [];
  for (let r = -reach; r <= reach; r++)
    for (let c = -reach; c <= reach; c++) {
      const col = (cell % width) + c;
      const at = cell + r * width + c;
      if (r * r + c * c < 6 && col >= 0 && col < width && at >= 0 && at < cells.length) out.push(at);
    }
  return out;
}
/** Whether a piece has an empty side, so that it can be taken off. */
export const isOpen = (board: Board, cell: number): boolean => {
  const next = sides(board, cell);
  return next.length < 4 || next.some((c) => !board.cells[c]);
};
/** The same place on the other half of the spirit. */
export const mirror = (width: number, cell: number): number => cell - (cell % width) + (width - 1 - (cell % width));

export const pieceCount = (cells: readonly (Piece | null)[]): number => cells.reduce((n, p) => n + (p ? 1 : 0), 0);
export const hitCount = (cells: readonly (Piece | null)[]): number => cells.reduce((n, p) => n + (p?.hp ?? 0), 0);

/** Connected bodies, the largest first; the one that starts higher wins a tie. */
export function bodies(board: Board): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  board.cells.forEach((p, start) => {
    if (!p || seen.has(start)) return;
    const body = [start];
    seen.add(start);
    for (const cell of body)
      for (const c of sides(board, cell))
        if (board.cells[c] && !seen.has(c)) {
          seen.add(c);
          body.push(c);
        }
    out.push(body);
  });
  return out.sort((a, b) => b.length - a.length);
}
/** The row (`across`) or column holding the most pieces; the first of equals. */
export function longest({ cells, width }: Board, across: boolean): number[] {
  const lines: number[][] = Array.from({ length: across ? cells.length / width : width }, () => []);
  cells.forEach((p, cell) => p && lines[across ? Math.floor(cell / width) : cell % width]!.push(cell));
  return lines.reduce((best, line) => (line.length > best.length ? line : best));
}
/** Every patch of one colour that has a piece in one of `places`, the largest first. */
export function patches(board: Board, places: number[]): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  for (const start of places) {
    const kind = board.cells[start]?.kind;
    if (kind === undefined || seen.has(start)) continue;
    const body = [start];
    seen.add(start);
    for (const cell of body)
      for (const c of sides(board, cell))
        if (board.cells[c]?.kind === kind && !seen.has(c)) {
          seen.add(c);
          body.push(c);
        }
    out.push(body);
  }
  return out.sort((a, b) => b.length - a.length);
}
