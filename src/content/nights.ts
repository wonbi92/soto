import type { ComboId, Night, SpawnEntry, StartSpirit } from '../core';

type Shape = 'dot' | 'bar2' | 'bar3' | 'bar4' | 'corner' | 'square' | 'tee' | 'zig';

const PIECE_IDS: Record<Shape, string[]> = {
  dot: ['dot'],
  bar2: ['bar2-h', 'bar2-v'],
  bar3: ['bar3-h', 'bar3-v'],
  bar4: ['bar4-h', 'bar4-v'],
  corner: ['corner-tl', 'corner-tr', 'corner-bl', 'corner-br'],
  square: ['square'],
  tee: ['tee'],
  zig: ['zig'],
};
const pool = (...shapes: Shape[]): string[] => shapes.flatMap((shape) => PIECE_IDS[shape]);

/** No 5-long bars: on an 8-wide board they decide games by luck. */
const COMMON = pool('bar2', 'bar3', 'bar4', 'corner', 'square', 'tee', 'zig');
const ALL_CHARMS = ['love', 'wealth', 'study', 'health', 'ward'];
/** The same combination rules every night, so that nothing a player learned stops being true. */
const COMBOS: ComboId[] = ['link', 'wardSweep', 'wealthGauge'];

/** Shorthands for a spawn table entry: turn within the period, then column. */
const basic = (at: number, col: number): SpawnEntry => ({ at, col, kind: 'basic' });
const fast = (at: number, col: number): SpawnEntry => ({ at, col, kind: 'fast' });
const standing = (row: number, col: number): StartSpirit => ({ row, col, kind: 'basic' });

/**
 * The nights the game offers, in order. Tuned with `npx tsx src/sim/cli.ts`; run it again after any change.
 *
 * `gaugeMax` is raised from night 2 on. Spirits break 20 to 40 blocks a night, so at the default of 3
 * the gauge hands out a free line every four or five turns and a careful player cannot lose.
 * Spirits standing on the board at the start put the gate at risk early: a basic spirit needs 20 turns from the top.
 *
 * From night 3 on the last watch sends more spirits than line clears alone can hold. It is meant to be won by the
 * charms gained before it (one at the start, one after each earlier watch): which ones, and on which lines.
 */
export const NIGHTS: Night[] = [
  {
    // Row 3 lacks only (3,3) and (3,4). Filling (3,4) leaves the gap right in the first spirit's path: a ready-made trap.
    id: 'night-1',
    name: '첫째 밤',
    seed: 101,
    blocks: [[3, 0], [3, 1], [3, 2], [3, 5], [3, 6], [3, 7]],
    spirits: [standing(1, 3)],
    pieces: ['dot', ...COMMON],
    charms: [],
    watches: [{ target: 10, period: 8, spawns: [basic(0, 6), basic(3, 1), basic(6, 4)] }],
  },
  {
    id: 'night-2',
    name: '둘째 밤',
    seed: 204,
    rules: { gaugeMax: 6 },
    blocks: [[7, 1], [7, 2], [7, 6], [8, 3], [9, 0], [9, 5]],
    spirits: [standing(1, 4)],
    pieces: COMMON,
    charms: ['love', 'wealth', 'health'],
    combos: COMBOS,
    watches: [
      { target: 3, period: 8, spawns: [basic(0, 2), basic(4, 5)] },
      { target: 7, period: 8, spawns: [basic(0, 1), basic(2, 6), basic(5, 3)] },
    ],
  },
  {
    id: 'night-3',
    name: '셋째 밤',
    seed: 311,
    rules: { gaugeMax: 10 },
    blocks: [[7, 1], [7, 4], [7, 6], [8, 2], [8, 5], [9, 0], [9, 3], [9, 7]],
    spirits: [standing(2, 2), standing(5, 5)],
    pieces: COMMON,
    charms: ALL_CHARMS,
    combos: COMBOS,
    openingPick: true,
    watches: [
      { target: 2, period: 8, spawns: [basic(0, 7), basic(3, 1)] },
      { target: 4, period: 8, spawns: [basic(0, 1), fast(2, 6), basic(5, 3)] },
      { target: 11, period: 8, spawns: [fast(0, 4), fast(2, 7), fast(4, 1), fast(6, 5)] },
    ],
  },
  {
    id: 'night-4',
    name: '넷째 밤',
    seed: 407,
    rules: { gaugeMax: 10 },
    blocks: [[6, 2], [6, 5], [7, 1], [7, 7], [8, 0], [8, 3], [8, 6], [9, 4]],
    spirits: [standing(1, 7), standing(2, 2), standing(3, 5)],
    pieces: COMMON,
    charms: ALL_CHARMS,
    combos: COMBOS,
    openingPick: true,
    watches: [
      { target: 2, period: 8, spawns: [basic(0, 7), fast(3, 1)] },
      { target: 4, period: 8, spawns: [fast(0, 1), fast(2, 6), fast(5, 3)] },
      { target: 12, period: 8, spawns: [fast(0, 4), fast(1, 7), fast(3, 1), fast(4, 5), fast(5, 2), fast(7, 6)] },
    ],
  },
  {
    id: 'night-5',
    name: '다섯째 밤',
    seed: 503,
    rules: { gaugeMax: 10 },
    blocks: [[6, 0], [6, 7], [7, 3], [7, 4], [8, 1], [8, 6], [9, 2], [9, 5]],
    spirits: [standing(1, 7), standing(2, 2), standing(3, 5)],
    pieces: COMMON,
    charms: ALL_CHARMS,
    combos: COMBOS,
    openingPick: true,
    watches: [
      { target: 2, period: 8, spawns: [fast(0, 6), fast(3, 0), basic(5, 3)] },
      { target: 5, period: 8, spawns: [fast(0, 1), fast(2, 6), fast(4, 3), fast(6, 7)] },
      { target: 16, period: 8, spawns: [fast(0, 4), fast(1, 7), fast(2, 0), fast(3, 1), fast(4, 5), fast(5, 2), fast(7, 6)] },
    ],
  },
];

/** Small untuned nights that the engine tests use. */
export const SAMPLE_NIGHTS: Night[] = [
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
