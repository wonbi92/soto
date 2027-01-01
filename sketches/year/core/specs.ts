import type { El, Tool } from './types';

export const SIDE = 3;
export const SLOTS = 9;
/** The biggest size: 1, big, and biggest. */
export const MOST = 3;
/** The night: no fight lasts longer (tenths of a second). */
export const NIGHT = 90;
/** Hits smaller than this bounce off a shell. */
export const SHELL = 20;
/** A kite touches the 액 this often while it holds. */
export const TOUCH = 4;

type Sizes = readonly [number, number, number];
export const TOOLS: Record<Tool, { every: number; n: Sizes; hits: number }> = {
  arrow: { every: 16, n: [9, 24, 72], hits: 1 },
  salt: { every: 12, n: [2, 5, 16], hits: 4 },
  fan: { every: 18, n: [3, 7, 15], hits: 0 },
  bell: { every: 14, n: [30, 70, 130], hits: 0 },
  kite: { every: 0, n: [8, 18, 36], hits: 0 },
};
/** What an element does per action of each tool. Fire: harm over a second and a half. Water: tenths of a second of delay. Lightning: harm at once. */
export const EXTRA: Record<Exclude<El, 'wind'>, Record<Tool, Sizes>> = {
  fire: { arrow: [5, 13, 36], salt: [6, 16, 42], fan: [5, 13, 36], bell: [3, 8, 20], kite: [3, 8, 20] },
  water: { arrow: [2, 4, 8], salt: [2, 4, 8], fan: [2, 4, 8], bell: [2, 4, 8], kite: [1, 2, 4] },
  bolt: { arrow: [9, 20, 42], salt: [5, 12, 26], fan: [6, 14, 30], bell: [4, 10, 22], kite: [4, 10, 22] },
};
/** A good neighbour adds this many times the element's own number, by its size. */
export const BOOST: Sizes = [2, 4, 6];
/** Wind in a tool: percent more often (kite and bell: percent more). */
export const WIND: Sizes = [40, 100, 180];
/** Water on a burning 액 hurts this much per tenth of a second of delay. */
export const DOUSE = 3;
