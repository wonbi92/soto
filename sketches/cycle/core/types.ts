/** A tool decides how something is delivered. */
export type Tool = 'arrow' | 'salt' | 'fan' | 'bell' | 'kite' | 'sieve' | 'bean';
/** An element decides what it does extra. */
export type El = 'fire' | 'water' | 'wind' | 'bolt';
/** What can come out of the pouch. */
export type Kind = Tool | El;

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
/** A table and the night it has to face. */
export interface Run extends Table {
  foe: Foe;
}

/** What an 액 is made of. */
export interface Nature {
  /** Fire hurts twice as much; water does nothing. */
  icy?: true;
  /** Fire does nothing; water also hurts. */
  burning?: true;
  /** Layers of fog: everything hurts half as much until wind has cleared them. */
  fog?: number;
  /** Layers of shell: each swallows one hit. Lightning breaks them all at once. */
  shell?: number;
  /** Too heavy to be pushed by a fan. */
  heavy?: true;
  /** Hard all over: whatever is not a critical hit hurts half as much. */
  hide?: true;
}
/** Small ones in a crowd, thick ones, the chief, who comes last and slowly, and a piece of the old year's chief that was called over. */
export type Who = 'small' | 'thick' | 'chief' | 'piece';
/** One part of a night's crowd: all of them alike. */
export interface Pack extends Nature {
  who: Who;
  n: number;
  hp: number;
  /** Tenths of a second until it reaches the house if nobody hinders it. */
  far: number;
  /** When the first one appears, and how many tenths lie between two of them. */
  from: number;
  gap: number;
  /** Which piece this is; on the old year's chief, the pieces still on it. */
  piece?: number;
  pieces?: readonly number[];
}
export interface Foe {
  name: string;
  packs: readonly Pack[];
  /** It blows hard this year: wind beside fire or water counts for so many steps more. */
  gust?: number;
}
/** A day of the calendar, the same in every year; who comes is told by the year. */
export interface Night {
  name: string;
  /** What the day itself brings, without any luck. */
  gift: readonly Kind[];
  /** The size of what comes out of the pouch this night. */
  size: number;
}
/** How a year was finished: by the element that did most on the last night, or by holding out. */
export type Way = El | 'time';

/** A tool that has become something else. */
export type Evo = 'bonfire' | 'whirl' | 'carry' | 'fine' | 'porridge';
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
  /** What its element does to each one it reaches; 0 for wind and for a fire that is out. */
  extra: number;
  /** How many times bigger good neighbours made it: 1, 2, 3 … */
  times: number;
  /** Percent of its hits that are critical. */
  crit: number;
  out: boolean;
  ice: boolean;
  /** Equal tools beside it that make it a size bigger than it is by itself. */
  mates?: number[];
  /** Bells that help it. */
  bells: number[];
  evo?: Evo;
}

/** ok; half in the fog; swallowed by a shell; of no use against this nature. */
export type How = 'ok' | 'half' | 'bounce' | 'none';
/** What one 액 got from one deed. `u` counts the crowd in the order it comes. */
export interface Blow {
  u: number;
  /** Harm at once, lightning and everything. */
  n: number;
  how: How;
  crit?: true;
  lit?: number;
  chill?: number;
  cracked?: true;
  cleared?: true;
}
/** One thing doing its deed. */
export interface Act {
  type: 'act';
  t: number;
  id: number;
  blows: Blow[];
  /** Tenths of a second the front one really went back. */
  push?: number;
  /** The whirl has gathered the crowd. */
  gather?: true;
  /** Those that stop to count the holes of the sieve. */
  held?: number[];
  /** This blow fell on a gathered crowd. */
  wide?: true;
}
export type Beat =
  | Act
  | { type: 'skill'; t: number; push: number }
  | { type: 'burn'; t: number; blows: { u: number; n: number; by: number }[] }
  /** The fire of one that died leaps to another. */
  | { type: 'jump'; t: number; id: number; from: number; to: number }
  | { type: 'hold'; t: number; id: number; n: number }
  /** The kite flies off with what it has caught. */
  | { type: 'carry'; t: number; id: number; blows: { u: number; n: number }[] }
  | { type: 'fall'; t: number; u: number; by: number }
  | { type: 'end'; t: number; won: boolean };
/** Where everybody is after a tenth of a second: 1 at the top of the sky, 0 at the door, -1 not there. */
export interface Step {
  at: number[];
  hp: number[];
  /** Somebody is held at the door. */
  held: boolean;
}
export interface Share {
  id: number;
  harm: number;
  kills: number;
  /** Tenths of a second by which it kept the foremost one away. */
  bought: number;
  /** Critical hits. */
  crits: number;
}
export interface Skilled {
  at: number;
  bought: number;
}
export interface Result {
  won: boolean;
  time: number;
  /** Health of the whole crowd that is left, and its share of all there was. */
  hp: number;
  part: number;
  /** How many are left of each sort. */
  left: Record<Who, number>;
  /** Who stood at the door when the night was lost. */
  at?: Who;
  /** It was not one that reached the house: the night was over before all were gone. */
  dawn: boolean;
  beats: Beat[];
  steps: Step[];
  shares: Share[];
  /** Whom a kite has held at the door. */
  caught: Who[];
  skill?: Skilled;
}
