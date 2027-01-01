/** A tool decides how something is delivered. */
export type Tool = 'arrow' | 'salt' | 'fan' | 'bell' | 'kite';
/** An element decides what it does extra. */
export type El = 'fire' | 'water' | 'wind' | 'bolt';

/** Who guards the house: decides which dishes count as neighbours, and has one skill a night. */
export type Keeper = 'dog' | 'magpie' | 'tiger';

/** Something the player owns: a tool, an element, or a tool with an element in it. */
export interface Thing {
  id: number;
  tool?: Tool;
  /** Size of the tool, 1 to 3 (two of the same size make the next one). */
  lv: number;
  el?: El;
  /** Size of the element, 1 to 3. */
  elv: number;
}
/** Plain JSON: what the player owns and where it lies. Whatever has no slot lies on the shelf. */
export interface Table {
  things: Thing[];
  at: Record<number, number>;
  nextId: number;
}
/** A table and the 액 it has to face. */
export interface Run extends Table {
  foe: Foe;
  /** Without one the table is the plain one, where only the four sides count. For measuring. */
  keeper?: Keeper;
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
/** A tool or an element; with a 2 or a 3 it comes in that size. */
export type Gift = Tool | El | `${Tool | El}${2 | 3}`;
/** One of the things held out before a night: where it comes from, and what it is. */
export interface Offer {
  from: string;
  gifts: readonly Gift[];
}
export interface Night {
  name: string;
  foe: Foe;
  offers: readonly Offer[];
}
/** How a year was finished: by the element that did most on the last night, or by holding out. */
export type Way = El | 'time';
export interface Year {
  name: string;
  nights: readonly Night[];
  /** The ways it can be finished; `scripts/sim.ts` finds a table for each. */
  ways: readonly Way[];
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
  /** The thing whose element it wears, if it has none of its own. */
  from?: number;
  /** Equal tools beside it that make it a size bigger than it is by itself. */
  mates?: number[];
  /** Bells that help it. */
  bells: number[];
}

export type How = 'ok' | 'miss' | 'bounce' | 'none';
/** One thing doing its deed. */
export interface Act {
  type: 'act';
  /** Done at the magpie's call, not in its own turn. */
  called?: true;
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
/** The keeper uses the skill. */
export interface Deed {
  type: 'skill';
  t: number;
  /** Tenths of a second the 액 went back (the dog). */
  push?: number;
  /** How often everything acts at once (the magpie). */
  calls?: number;
  /** Tenths of a second during which harm is doubled (the tiger). */
  lasts?: number;
}
export type Beat = (Act | Deed | { type: 'burn'; t: number; n: number; double: boolean; roared?: true } | { type: 'hold'; t: number; id: number; n: number } | { type: 'end'; t: number; won: boolean }) & { hp: number; fog: number; shell: number };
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
/** What the skill did in a fight. */
export interface Skilled {
  /** The tenth of a second at which it was used. */
  at: number;
  harm: number;
  bought: number;
  /** Its harm by the element that carried it. */
  by: Partial<Record<El, number>>;
  /** It changed nothing at all. */
  idle: boolean;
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
  /** Only if it was used. Its harm and time are not in the shares of the tools. */
  skill?: Skilled;
}
