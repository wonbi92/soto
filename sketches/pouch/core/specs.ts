import type { Cell, Foe, Kind, Round, Spec } from './types';

export const SIZE = 4;
export const LANTERN = 40;
/** The fight ends when the moon has set: ten seconds. */
export const NIGHT = 100;

const ONE: readonly Cell[] = [[0, 0]];
const WIDE: readonly Cell[] = [[0, 0], [1, 0]];
const TALL: readonly Cell[] = [[0, 0], [0, 1]];
const BLOCK: readonly Cell[] = [[0, 0], [1, 0], [0, 1], [1, 1]];
const ELL: readonly Cell[] = [[0, 0], [0, 1], [1, 1]];

export const SPECS: Record<Kind, Spec> = {
  bean: { name: '팥', lucks: [4], shape: ONE, effect: { type: 'hit', every: 10, n: [2, 5, 10] } },
  mugwort: { name: '쑥', lucks: [3], shape: WIDE, effect: { type: 'shield', every: 20, n: [4, 9, 20] } },
  brush: { name: '붓', lucks: [2], shape: TALL, effect: { type: 'hit', every: 20, n: [8, 17, 36] } },
  bell: { name: '방울', lucks: [0], shape: ONE, effect: { type: 'help', speed: [50, 80, 120], arrows: ['l', 'r'] } },
  coin: { name: '엽전', lucks: [1], shape: ONE, effect: { type: 'help', power: [2, 4, 8], arrows: ['u', 'd'] } },
  salt: { name: '소금', lucks: [3], shape: ONE, effect: { type: 'weaken', n: [1, 3, 6] } },
  fan: { name: '부채', lucks: [0], shape: ELL, effect: { type: 'slow', n: [40, 90, 200] } },
  strainer: { name: '복조리', lucks: [1], shape: BLOCK, effect: { type: 'shield', every: 20, n: [9, 20, 44] } },

  firework: { name: '불꽃놀이', lucks: [0, 4], shape: TALL, effect: { type: 'hit', every: 15, n: [3, 6, 12], shots: 3 } },
  moneybolt: { name: '돈벼락', lucks: [1, 4], shape: TALL, effect: { type: 'hit', every: 20, n: [6, 12, 24], grow: [3, 6, 12] } },
  honours: { name: '장원급제', lucks: [2, 4], shape: ELL, effect: { type: 'hit', every: 20, n: [14, 28, 56], pierce: true } },
  longevity: { name: '장수복', lucks: [3, 4], shape: WIDE, effect: { type: 'counter', n: [6, 13, 28] } },
  bundle: { name: '복덩이', lucks: [0, 1], shape: ONE, effect: { type: 'help', power: [2, 4, 8], speed: [50, 80, 120], arrows: ['l', 'r', 'u', 'd'] } },
  starflower: { name: '별꽃불', lucks: [0, 3], shape: ONE, effect: { type: 'stun', every: 30, n: [10, 15, 22] } },
};

export const RECIPES: ReadonlyArray<readonly [Kind, Kind, Kind]> = [
  ['bell', 'bean', 'firework'],
  ['coin', 'bean', 'moneybolt'],
  ['brush', 'bean', 'honours'],
  ['mugwort', 'bean', 'longevity'],
  ['bell', 'coin', 'bundle'],
  ['bell', 'salt', 'starflower'],
];
/** Fusing starts with this round (counted from 0), so that merging and neighbours are met first. */
export const FUSE_FROM = 4;
export const CHAPTER = 5;

const foe = (name: string, hp: number, hit: number, every: number, trait: Partial<Foe> = {}): Foe => ({ name, hp, hit, every, ...trait });

export const ROUNDS: readonly Round[] = [
  { gifts: ['bean', 'bean'], cells: ['....', '.##.', '.##.', '....'], foe: foe('꼬마 액', 20, 2, 20) },
  { gifts: ['mugwort', 'bean'], cells: ['....', '.##.', '.##.', '....'], foe: foe('매운 액', 45, 11, 20) },
  { gifts: ['brush', 'bean'], cells: ['....', '###.', '###.', '....'], foe: foe('덩치 액', 95, 10, 20) },
  { gifts: ['bell', 'coin'], cells: ['....', '###.', '###.', '###.'], foe: foe('큰 액', 150, 11, 20) },
  { gifts: ['bean', 'bell'], cells: ['....', '###.', '###.', '###.'], foe: foe('더 큰 액', 170, 12, 20) },
  { gifts: ['salt', 'brush'], cells: ['....', '####', '####', '####'], foe: foe('껍질 액', 240, 12, 20, { shell: 6 }) },
  { gifts: ['fan', 'mugwort'], cells: ['....', '####', '####', '####'], foe: foe('성급한 액', 250, 5, 5) },
  { gifts: ['strainer', 'brush'], cells: ['.##.', '####', '####', '####'], foe: foe('붉은 액', 130, 12, 20, { immune: 4 }) },
  { gifts: ['coin', 'bean'], cells: ['.##.', '####', '####', '####'], foe: foe('안개 액', 215, 14, 20, { cap: 5 }) },
  { gifts: ['bell', 'salt'], cells: ['####', '####', '####', '####'], foe: foe('묵은 액', 500, 10, 15, { grow: 3, shell: 10 }) },
];
