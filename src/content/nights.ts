import type { Night } from '../core';

/** Sample nights for tests and a first manual play. Not tuned. */
export const NIGHTS: Night[] = [
  {
    id: 'sample-small',
    name: '맛보기 밤',
    seed: 11,
    rules: { rows: 8, cols: 6 },
    blocks: [
      [6, 0],
      [6, 1],
      [6, 4],
      [7, 5],
    ],
    pieces: ['dot', 'bar2-h', 'bar2-v', 'bar3-h', 'bar3-v', 'corner-tl', 'corner-br', 'square'],
    charms: [],
    watches: [
      {
        target: 3,
        period: 6,
        spawns: [
          { at: 0, col: 2, kind: 'basic' },
          { at: 3, col: 4, kind: 'basic' },
        ],
      },
    ],
  },
  {
    id: 'sample-standard',
    name: '첫 세 고비 밤',
    seed: 2027,
    blocks: [
      [7, 1],
      [7, 2],
      [8, 5],
      [8, 6],
      [9, 0],
      [9, 3],
    ],
    pieces: [
      'dot',
      'bar2-h',
      'bar2-v',
      'bar3-h',
      'bar3-v',
      'corner-tl',
      'corner-tr',
      'corner-bl',
      'corner-br',
      'square',
      'bar4-h',
      'bar4-v',
      'tee',
      'zig',
      'bar5-h',
      'bar5-v',
    ],
    charms: ['love', 'wealth', 'study', 'health', 'ward'],
    watches: [
      {
        target: 3,
        period: 8,
        spawns: [
          { at: 0, col: 3, kind: 'basic' },
          { at: 4, col: 6, kind: 'basic' },
        ],
      },
      {
        target: 4,
        period: 9,
        spawns: [
          { at: 0, col: 1, kind: 'basic' },
          { at: 3, col: 5, kind: 'basic' },
          { at: 6, col: 2, kind: 'fast' },
        ],
      },
      {
        target: 5,
        period: 8,
        spawns: [
          { at: 0, col: 4, kind: 'basic' },
          { at: 2, col: 0, kind: 'basic' },
          { at: 5, col: 7, kind: 'fast' },
        ],
      },
    ],
  },
];
