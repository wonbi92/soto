import type { El, Evo, Kind, Tool } from './types';

export const SIDE = 3;
export const SLOTS = 9;
/** The biggest size: 1, big, and biggest. */
export const MOST = 3;
/** Towards morning whoever is left pours down on the house, twice as fast, and nothing pushes or slows them any more (tenths of a second). */
export const DAWN = 110;
/** No fight lasts longer. */
export const NIGHT = 170;
/** A kite touches what it holds this often. */
export const TOUCH = 4;
export const KINDS: readonly Kind[] = ['arrow', 'salt', 'fan', 'bell', 'kite', 'fire', 'water', 'wind', 'bolt'];

type Sizes = readonly [number, number, number];
/** `reach`: how many its element touches. The hit of an arrow falls on one, those of salt on as many different ones. */
export const TOOLS: Record<Tool, { every: number; n: Sizes; hits: number; reach: number }> = {
  arrow: { every: 16, n: [10, 27, 72], hits: 1, reach: 1 },
  salt: { every: 12, n: [3, 8, 18], hits: 4, reach: 4 },
  fan: { every: 18, n: [3, 6, 11], hits: 0, reach: 3 },
  bell: { every: 14, n: [30, 50, 80], hits: 0, reach: 1 },
  kite: { every: 0, n: [12, 24, 42], hits: 0, reach: 4 },
};
/** What an element does to each one it reaches. Fire: harm over a second and a half. Water: tenths of a second of delay. Lightning: harm at once. */
export const EXTRA: Record<Exclude<El, 'wind'>, Record<Tool, Sizes>> = {
  fire: { arrow: [6, 15, 38], salt: [2, 5, 12], fan: [3, 7, 18], bell: [3, 8, 20], kite: [3, 8, 20] },
  water: { arrow: [3, 6, 12], salt: [2, 4, 8], fan: [2, 4, 8], bell: [2, 4, 8], kite: [1, 2, 4] },
  bolt: { arrow: [9, 21, 48], salt: [2, 5, 12], fan: [3, 7, 17], bell: [4, 10, 22], kite: [3, 7, 17] },
};
/** A good neighbour adds this many times the element's own number, by its size. */
export const BOOST: Sizes = [1, 2, 3];
/** Wind in a tool: percent more often (kite and bell: percent more). */
export const WIND: Sizes = [40, 90, 150];
/** Water on a burning 액 hurts this much per tenth of a second of delay. */
export const DOUSE = 3;
/** The chief is heavy: pushes move it by this part. */
export const HEAVY = 0.5;
/** The dog drives everyone back by this part of the way they have come. */
export const BARK = 1 / 2;

/** Percent of blows (arrow, grain of salt, lightning; not fire) that hurt twice, and how much lightning in the tool adds by its size. */
export const CRIT = { base: 15, bolt: [10, 20, 30] as Sizes, times: 2 };

/** How many more the next blow reaches after the whirl has gathered the crowd. */
export const GATHER = 6;
/** Harm to everyone the kite flies off with, by its size. */
export const CARRY: Sizes = [0, 150, 420];
/** Tenths of a second until that kite is back. */
export const RETURN = 30;
/** What makes a tool something else: it must be big, hold one of these elements and have this beside it. */
export const EVOS: Record<Evo, { tool: Tool; holds: readonly El[]; beside: Kind }> = {
  bonfire: { tool: 'arrow', holds: ['fire'], beside: 'wind' },
  whirl: { tool: 'fan', holds: ['wind'], beside: 'bell' },
  carry: { tool: 'kite', holds: ['fire', 'wind'], beside: 'fan' },
};
export const EVO_LIST = Object.keys(EVOS) as Evo[];
