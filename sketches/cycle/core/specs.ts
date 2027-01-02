import type { El, Evo, Kind, Tool } from './types';

export const SIDE = 3;
export const SLOTS = 9;
/** The biggest size: 1, big, and biggest. */
export const MOST = 3;
/** Towards morning whoever is left pours down on the house, twice as fast, and nothing pushes or slows them any more (tenths of a second). */
export const DAWN = 100;
/** No fight lasts longer. */
export const NIGHT = 170;
/** A kite touches what it holds this often. */
export const TOUCH = 4;
export const KINDS: readonly Kind[] = ['arrow', 'salt', 'fan', 'bell', 'kite', 'sieve', 'bean', 'fire', 'water', 'wind', 'bolt'];
export const TOOL_KINDS = KINDS.slice(0, 7) as readonly Tool[];
export const EL_KINDS = KINDS.slice(7) as readonly El[];

type Sizes = readonly [number, number, number];
/** `reach`: how many its element touches. The hit of an arrow falls on one, those of salt on as many different ones. */
export const TOOLS: Record<Tool, { every: number; n: Sizes; hits: number; reach: number }> = {
  arrow: { every: 16, n: [10, 27, 72], hits: 1, reach: 1 },
  salt: { every: 12, n: [3, 7, 16], hits: 4, reach: 4 },
  fan: { every: 18, n: [3, 6, 11], hits: 0, reach: 3 },
  bell: { every: 14, n: [30, 50, 80], hits: 0, reach: 1 },
  kite: { every: 0, n: [12, 24, 42], hits: 0, reach: 4 },
  // Holds the one with the most health, wherever it is: it stops to count the holes.
  sieve: { every: 24, n: [14, 24, 38], hits: 0, reach: 1 },
  // Scattered wide and weak, but every bean takes layers off.
  bean: { every: 14, n: [2, 4, 9], hits: 6, reach: 6 },
};
/** What an element does to each one it reaches. Fire: harm over a second and a half. Water: tenths of a second of delay. Lightning: harm at once. */
export const EXTRA: Record<Exclude<El, 'wind'>, Record<Tool, Sizes>> = {
  fire: { arrow: [6, 15, 38], salt: [2, 5, 12], fan: [3, 7, 18], bell: [3, 8, 20], kite: [3, 8, 20], sieve: [8, 20, 50], bean: [1, 3, 7] },
  water: { arrow: [3, 6, 12], salt: [2, 4, 8], fan: [2, 4, 8], bell: [2, 4, 8], kite: [1, 2, 4], sieve: [4, 8, 14], bean: [1, 2, 4] },
  bolt: { arrow: [9, 21, 48], salt: [2, 5, 12], fan: [3, 7, 17], bell: [4, 10, 22], kite: [3, 7, 17], sieve: [12, 28, 64], bean: [1, 3, 7] },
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

/** Percent of blows (arrow, grain of salt, lightning; not fire) that hurt three times as much, and how much lightning in the tool adds by its size. */
export const CRIT = { base: 15, bolt: [10, 20, 30] as Sizes, times: 3 };

/** The fire of a bonfire leaps from one that dies to so many of the foremost ones that have none yet. */
export const LEAP = { to: 2, reach: 6 };
/** How many more the next blow reaches after the whirl has gathered the crowd. */
export const GATHER = 6;
/** Harm to everyone the kite flies off with, by its size. */
export const CARRY: Sizes = [0, 150, 420];
/** Tenths of a second until that kite is back. */
export const RETURN = 30;
/** Layers that one bean takes off besides the layer of shell that swallows it. */
export const PEEL = { shell: 1, fog: 1 };
/** Percent more critical hits on one that is counting the holes of a sieve, by the size of the sieve. */
export const BUSY: Sizes = [20, 35, 50];
/** The fine sieve holds so many at once. */
export const FINE = 3;
/** The porridge sticks: so many tenths of a second of delay, and every layer comes off. */
export const STICK = 5;
/** What makes a tool something else: it must be big, hold one of these elements and have this beside it. */
export const EVOS: Record<Evo, { tool: Tool; holds: readonly El[]; beside: Kind }> = {
  bonfire: { tool: 'arrow', holds: ['fire'], beside: 'wind' },
  whirl: { tool: 'fan', holds: ['wind'], beside: 'bell' },
  carry: { tool: 'kite', holds: ['fire', 'wind'], beside: 'fan' },
  fine: { tool: 'sieve', holds: ['water', 'wind'], beside: 'kite' },
  porridge: { tool: 'bean', holds: ['fire'], beside: 'salt' },
};
/** What a hit that is not critical does to a hard one. */
export const HIDE = 0.5;
export const EVO_LIST = Object.keys(EVOS) as Evo[];
