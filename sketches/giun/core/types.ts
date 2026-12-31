/** A tool decides how something is delivered. */
export type Tool = 'arrow' | 'salt' | 'fan' | 'bell' | 'kite';
/** An element decides what it does extra. */
export type El = 'fire' | 'water' | 'wind' | 'bolt';

/** Something the player owns: a tool, an element, or a tool with an element in it. */
export interface Thing {
  id: number;
  tool?: Tool;
  /** Size of the tool, 1 or 2 (two of the same make one big one). */
  lv: number;
  el?: El;
  /** Size of the element, 1 or 2. */
  elv: number;
}
/** Plain JSON. Whatever has no slot lies on the shelf. */
export interface Run {
  round: number;
  things: Thing[];
  at: Record<number, number>;
  nextId: number;
  done: boolean;
}

/** What the 액 is made of. Each nature answers to exactly one element. */
export interface Foe {
  name: string;
  hp: number;
  /** Tenths of a second until it reaches the house if nobody hinders it. */
  far: number;
  /** Fire hurts twice as much; water does nothing. */
  icy?: true;
  /** Fire does nothing; water also hurts. */
  burning?: true;
  /** Layers of fog; everything misses until wind has cleared them. */
  fog?: number;
  /** Layers of shell; only lightning and hits of SHELL or more get through. Lightning breaks a layer. */
  shell?: number;
}
export interface Round {
  gifts: (Tool | El)[];
  foe: Foe;
}

export type Reaction = 'blaze' | 'out' | 'spark' | 'ice';
export interface Link {
  a: number;
  b: number;
  what: Reaction;
}
/** A thing on the board as it stands with its neighbours. */
export interface Active {
  thing: Thing;
  slot: number;
  /** Tenths of a second between two actions; 0 for the kite and for a bare element. */
  every: number;
  /** Each hit, the push, the help in percent, or how long the kite holds. */
  n: number;
  /** What its element does per action; 0 for wind and for a fire that is out. */
  extra: number;
  /** How many times bigger good neighbours made it: 1, 2, 3 … */
  times: number;
  out: boolean;
  ice: boolean;
  /** Bells that help it. */
  bells: number[];
}

export type How = 'ok' | 'miss' | 'bounce' | 'none';
/** One thing doing its deed. */
export interface Act {
  type: 'act';
  t: number;
  id: number;
  hits: { n: number; how: How }[];
  fire?: { n: number; how: How };
  water?: { n: number; how: How; hurt: number };
  bolt?: { n: number; how: How };
  /** Tenths of a second it really went back. */
  push?: number;
  /** A layer of fog or shell that went. */
  cleared?: true;
  cracked?: true;
}
export type Beat = (Act | { type: 'burn'; t: number; n: number; double: boolean } | { type: 'hold'; t: number; id: number; n: number } | { type: 'end'; t: number; won: boolean }) & { hp: number; fog: number; shell: number };
/** Where the 액 is at each tenth of a second. */
export interface Step {
  /** 1 at the top of the sky, 0 at the lantern. */
  dist: number;
  state: '' | 'slow' | 'stop' | 'held';
}
export interface Share {
  id: number;
  harm: number;
  /** Tenths of a second it kept the 액 away. */
  delay: number;
  /** Tenths of a second really gained by it before the end: a slowing that never came into effect does not count. */
  bought: number;
  wasted: number;
  missed: number;
}
export interface Result {
  won: boolean;
  time: number;
  hp: number;
  fog: number;
  shell: number;
  /** The night ended before the 액 was gone. */
  dawn: boolean;
  beats: Beat[];
  steps: Step[];
  shares: Share[];
}
