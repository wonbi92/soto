import type { El, Foe, Round, Tool } from './types';

export const SIDE = 3;
export const SLOTS = 9;
export const CHAPTER = 5;
/** The night: no fight lasts longer (tenths of a second). */
export const NIGHT = 90;
/** Hits smaller than this bounce off a shell. */
export const SHELL = 20;
/** A kite touches the 액 this often while it holds. */
export const TOUCH = 4;

type Two = readonly [number, number];
export const TOOLS: Record<Tool, { every: number; n: Two; hits: number }> = {
  arrow: { every: 16, n: [9, 24], hits: 1 },
  salt: { every: 12, n: [2, 5], hits: 4 },
  fan: { every: 18, n: [3, 7], hits: 0 },
  bell: { every: 14, n: [30, 70], hits: 0 },
  kite: { every: 0, n: [8, 18], hits: 0 },
};
/** What an element does per action of each tool. Fire: harm over a second and a half. Water: tenths of a second of delay. Lightning: harm at once. */
export const EXTRA: Record<Exclude<El, 'wind'>, Record<Tool, Two>> = {
  fire: { arrow: [5, 12], salt: [6, 15], fan: [5, 12], bell: [3, 8], kite: [3, 8] },
  water: { arrow: [2, 4], salt: [2, 4], fan: [2, 4], bell: [2, 4], kite: [1, 2] },
  bolt: { arrow: [9, 22], salt: [5, 12], fan: [6, 15], bell: [4, 10], kite: [4, 10] },
};
/** A good neighbour of size 1 adds this many times the element's own number, one of size 2 twice as many. */
export const BOOST = 2;
/** Wind in a tool: percent more often (kite and bell: percent more). */
export const WIND: Two = [40, 100];
/** Water on a burning 액 hurts this much per tenth of a second of delay. */
export const DOUSE = 3;

const foe = (name: string, hp: number, far: number, more: Partial<Foe> = {}): Foe => ({ name, hp, far, ...more });
/** Each round's gifts arrive before its fight. */
export const ROUNDS: readonly Round[] = [
  { gifts: ['arrow', 'fire'], foe: foe('얼음 액', 27, 60, { icy: true }) },
  { gifts: ['salt', 'water'], foe: foe('불 액', 65, 50, { burning: true }) },
  { gifts: ['wind'], foe: foe('얼음 액', 65, 50, { icy: true }) },
  { gifts: ['fan', 'arrow'], foe: foe('안개 액', 104, 50, { fog: 2 }) },
  { gifts: ['bolt', 'bell'], foe: foe('껍질 액', 180, 50, { shell: 2 }) },
  { gifts: ['fire', 'kite'], foe: foe('큰 얼음 액', 380, 50, { icy: true }) },
  { gifts: ['wind', 'salt'], foe: foe('짙은 안개 액', 450, 50, { fog: 4 }) },
  { gifts: ['water', 'bolt'], foe: foe('두꺼운 껍질 액', 680, 50, { shell: 4 }) },
  { gifts: ['arrow', 'water'], foe: foe('안개 낀 불 액', 900, 50, { burning: true, fog: 3 }) },
  { gifts: ['wind', 'fire'], foe: foe('껍질 쓴 얼음 액', 900, 50, { icy: true, shell: 3 }) },
];
