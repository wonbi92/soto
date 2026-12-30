import type { Kind } from './types';

/** The cells each luck burns around every tag it takes off, as [column, row] steps. */
export const SHAPES: Readonly<Record<Kind, readonly (readonly [number, number])[]>> = {
  0: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  1: [[-1, 0], [1, 0], [-2, 0], [2, 0]],
  2: [[0, -1], [0, 1], [0, -2], [0, 2]],
  3: [[0, -1], [-1, 0], [1, 0], [0, 1]],
  4: [[-1, -2], [1, -2], [2, -1], [2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1]],
};

/** All cells of the board a fire of these shapes reaches from `cell`, each once. */
export function burnCells(cell: number, shapes: readonly Kind[], cols: number, count: number): number[] {
  const x = cell % cols;
  const y = Math.floor(cell / cols);
  const out = new Set<number>();
  for (const kind of shapes)
    for (const [dx, dy] of SHAPES[kind]) {
      const c = (y + dy) * cols + x + dx;
      if (x + dx >= 0 && x + dx < cols && c >= 0 && c < count) out.add(c);
    }
  return [...out];
}
