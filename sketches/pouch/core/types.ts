/** The five lucks: 0 연애, 1 재물, 2 공부, 3 건강, 4 액막이. */
export type Luck = 0 | 1 | 2 | 3 | 4;
export type Kind =
  | 'bean' | 'mugwort' | 'brush' | 'bell' | 'coin' | 'salt' | 'fan' | 'strainer'
  | 'firework' | 'moneybolt' | 'honours' | 'longevity' | 'bundle' | 'starflower';

/** What an item does. Times are tenths of a second; numbers are per strength (1, 2, 3). */
export type Effect =
  /** Hits the 액. `shots` at once, `grow` stronger after each beat, `pierce` goes through a shell. */
  | { type: 'hit'; every: number; n: Levels; shots?: number; grow?: Levels; pierce?: boolean }
  /** Puts a shield in front of the lantern. */
  | { type: 'shield'; every: number; n: Levels }
  /** Strikes back each time the 액 hits. */
  | { type: 'counter'; n: Levels }
  /** Holds the 액 still, in tenths of a second. */
  | { type: 'stun'; every: number; n: Levels }
  /** The 액 is slower by this many percent. */
  | { type: 'slow'; n: Levels }
  /** Every blow of the 액 is smaller by this much. */
  | { type: 'weaken'; n: Levels }
  /** Helps the items its arrows touch: `power` is added to their number, `speed` is percent faster. */
  | { type: 'help'; power?: Levels; speed?: Levels; arrows: readonly Dir[] };
export type Levels = readonly [number, number, number];
export type Dir = 'l' | 'r' | 'u' | 'd';
export type Cell = readonly [x: number, y: number];

export interface Spec {
  name: string;
  lucks: readonly Luck[];
  shape: readonly Cell[];
  effect: Effect;
}
export interface Item {
  id: number;
  kind: Kind;
  /** 1 to 3. */
  lv: number;
  /** The two items this one was made from. Taking it apart gives them back. */
  parts?: [Item, Item];
}
export interface Foe {
  name: string;
  hp: number;
  hit: number;
  /** Tenths of a second between blows. */
  every: number;
  /** Hits smaller than this bounce off. */
  shell?: number;
  /** One hit never takes more than this. */
  cap?: number;
  /** Each blow is this much stronger than the last. */
  grow?: number;
  /** Items with this luck in them do nothing to it. */
  immune?: Luck;
}
export interface Round {
  foe: Foe;
  /** Items that arrive with this round. Always the same. */
  gifts: readonly Kind[];
  /** Open cells of the pouch: '#' open, '.' closed. */
  cells: readonly string[];
}
/** The whole state of a run. Plain JSON. */
export interface Run {
  round: number;
  items: Item[];
  /** Item id → the cell (0–15) of its top left corner. Anything not here is on the shelf. */
  at: Record<number, number>;
  nextId: number;
  done: boolean;
}

export type Beat =
  | { t: number; type: 'hit'; id: number; n: number; how: 'ok' | 'bounce' | 'immune' | 'capped'; hp: number }
  | { t: number; type: 'shield'; id: number; n: number; shield: number }
  | { t: number; type: 'stun'; id: number }
  | { t: number; type: 'blow'; n: number; blocked: number; lantern: number; shield: number }
  | { t: number; type: 'end'; won: boolean };

export interface Share {
  id: number;
  /** Harm to the 액, and harm kept from the lantern, that came from this item. */
  harm: number;
  guard: number;
  bounced: number;
  immune: number;
  /** For helpers: how many items its arrows helped. */
  helped: number;
}
export interface Result {
  won: boolean;
  /** Tenths of a second. */
  time: number;
  hp: number;
  lantern: number;
  beats: Beat[];
  shares: Share[];
}
