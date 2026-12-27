import { CELLS, COLS, KINDS, MIN_PATH, ROWS, type Kind } from './types';
import { randomInt } from './rng';

export const rowOf = (cell: number): number => Math.floor(cell / COLS);
export const colOf = (cell: number): number => cell % COLS;

export function touching(a: number, b: number): boolean {
  return a !== b && Math.abs(rowOf(a) - rowOf(b)) <= 1 && Math.abs(colOf(a) - colOf(b)) <= 1;
}

const NEIGHBOURS: readonly number[][] = Array.from({ length: CELLS }, (_, a) =>
  Array.from({ length: CELLS }, (_, b) => b).filter((b) => touching(a, b)),
);

/** With a bridging charm in the row, health orbs link with every luck. */
export const HEALTH: Kind = 3;

/** The luck of a path: that of its first orb that is not a bridge. */
export function pathKind(board: readonly Kind[], path: readonly number[], bridges: boolean): Kind {
  const cell = bridges ? path.find((c) => board[c] !== HEALTH) : path[0];
  return board[cell ?? path[0]!]!;
}

/** Whether an orb may join a path of the given luck. */
export const joins = (orb: Kind, kind: Kind, bridges: boolean): boolean =>
  orb === kind || (bridges && (orb === HEALTH || kind === HEALTH));

export function isPath(board: readonly Kind[], path: readonly number[], bridges = false): boolean {
  if (path.length < MIN_PATH || new Set(path).size !== path.length) return false;
  if (!path.every((cell) => Number.isInteger(cell) && cell >= 0 && cell < CELLS)) return false;
  const kind = pathKind(board, path, bridges);
  return path.every((cell, i) => joins(board[cell]!, kind, bridges) && (i === 0 || touching(cell, path[i - 1]!)));
}

/** The longest path found for each luck, or an empty one. The search is capped, so a huge cluster may give a slightly shorter path. */
export function longestPaths(board: readonly Kind[], bridges = false, effort = 2500): number[][] {
  return KINDS.map((_, k) => {
    const kind = k as Kind;
    const fits = board.map((orb) => orb === kind || (bridges && orb === HEALTH));
    let best: number[] = [];
    if (!board.includes(kind)) return best;
    let budget = effort;
    const used = new Set<number>();
    const path: number[] = [];
    const walk = (cell: number): void => {
      if (budget-- <= 0) return;
      used.add(cell);
      path.push(cell);
      if (path.length > best.length && path.some((c) => board[c] === kind)) best = [...path];
      for (const next of NEIGHBOURS[cell]!) if (fits[next] && !used.has(next)) walk(next);
      path.pop();
      used.delete(cell);
    };
    const share = Math.ceil(effort / Math.max(1, fits.filter(Boolean).length));
    for (let cell = 0; cell < CELLS; cell++) {
      if (!fits[cell]) continue;
      budget = share;
      walk(cell);
    }
    return best;
  });
}

export function hasMove(board: readonly Kind[], bridges = false): boolean {
  // Three orbs in a path always have a middle one.
  for (let mid = 0; mid < CELLS; mid++) {
    for (const a of NEIGHBOURS[mid]!) for (const b of NEIGHBOURS[mid]!) if (a < b && isPath(board, [a, mid, b], bridges)) return true;
  }
  return false;
}

export const drawOrb = (seed: number, index: number): Kind => randomInt(seed, 'orb', index, KINDS.length) as Kind;

/**
 * Removes the path, lets orbs fall and fills from the top, column by column, lowest gap first.
 * The first `dye.count` new orbs take the luck `dye.kind`; the stream moves on all the same.
 */
export function refill(
  board: readonly Kind[],
  path: readonly number[],
  seed: number,
  drawn: number,
  dye: { kind: Kind; count: number } = { kind: 0, count: 0 },
): { board: Kind[]; falls: number[]; drawn: number } {
  const gone = new Set(path);
  let dyed = dye.count;
  const next = [...board];
  const falls = board.map(() => 0);
  for (let col = 0; col < COLS; col++) {
    let to = ROWS - 1;
    for (let row = ROWS - 1; row >= 0; row--) {
      const cell = row * COLS + col;
      if (gone.has(cell)) continue;
      next[to * COLS + col] = board[cell]!;
      falls[to * COLS + col] = to - row;
      to--;
    }
    const gaps = to + 1;
    for (; to >= 0; to--) {
      next[to * COLS + col] = dyed-- > 0 ? dye.kind : drawOrb(seed, drawn);
      drawn++;
      falls[to * COLS + col] = gaps;
    }
  }
  return { board: next, falls, drawn };
}

/** Shuffles until a move exists. */
export function reshuffle(board: readonly Kind[], seed: number, shuffled: number, bridges = false): { board: Kind[]; shuffled: number } {
  const next = [...board];
  for (let attempt = 0; attempt < 40; attempt++) {
    for (let i = CELLS - 1; i > 0; i--) {
      const j = randomInt(seed, 'shuffle', shuffled++, i + 1);
      [next[i], next[j]] = [next[j]!, next[i]!];
    }
    if (hasMove(next, bridges)) return { board: next, shuffled };
  }
  next[0] = next[1] = next[2] = next[0]!;
  return { board: next, shuffled };
}
