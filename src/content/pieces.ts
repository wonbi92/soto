import type { PieceDef } from '../core';

function piece(id: string, ...shape: string[]): PieceDef {
  const cells: [number, number][] = [];
  shape.forEach((line, row) => [...line].forEach((ch, col) => ch === '#' && cells.push([row, col])));
  return { id, cells };
}

/** Every piece. There is no rotation, so each orientation is a piece of its own. Ids are saved in games: do not rename. */
export const PIECES: PieceDef[] = [
  piece('dot', '#'),
  piece('bar2-h', '##'),
  piece('bar2-v', '#', '#'),
  piece('bar3-h', '###'),
  piece('bar3-v', '#', '#', '#'),
  // Corners are named after where the corner cell sits in the 2×2 box.
  piece('corner-tl', '##', '#.'),
  piece('corner-tr', '##', '.#'),
  piece('corner-bl', '#.', '##'),
  piece('corner-br', '.#', '##'),
  piece('square', '##', '##'),
  piece('bar4-h', '####'),
  piece('bar4-v', '#', '#', '#', '#'),
  piece('tee', '###', '.#.'),
  piece('zig', '##.', '.##'),
  piece('bar5-h', '#####'),
  piece('bar5-v', '#', '#', '#', '#', '#'),
];
