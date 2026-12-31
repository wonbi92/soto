/** 0 연애, 1 재물, 2 공부, 3 건강, 4 액막이 */
export type Luck = 0 | 1 | 2 | 3 | 4;
/** What is coming down: one thick column, one thin wide row, a few big lumps, or wisps all over. */
export type Shape = 'pillar' | 'wide' | 'lump' | 'loose';
export type Slots = (Luck | null)[]; // 0 and 1 share a pair, 2 and 3 share a pair
/** The lucks of one pair of slots, lower first: `''` plain beans, `'1'` one talisman, `'13'` a pair, `'11'` the same twice. */
export type Key = string;

export interface Aek {
  id: number;
  luck: Luck;
  hp: number;
  shape: Shape;
  /** Wear it has taken, by what wore it. */
  got: Record<Key, number>;
}
export interface Coming { luck: Luck; hp: number; shape: Shape }
export type Row = (Coming | null)[];

export interface Bean {
  id: number;
  side: 0 | 1;
  x: number; y: number; vx: number; vy: number;
  r: number;
  /** How often its talisman can still go off. */
  charges: number;
  /** How often it still jumps back up from the house. */
  jumps: number;
  power: number;
  /** Flies straight, without falling. */
  straight: boolean;
  /** A splinter: wears once and is gone. */
  splinter: boolean;
  /** The 액 a straight bean is inside of right now. */
  inside: number[];
  hits: number;
}
/** Something that happens a little later: the next step of a vine or a chain. */
export interface Later { at: number; side: 0 | 1; what: 'vine' | 'chain'; from: number; left: number; seen: number[] }

export interface Flight {
  tick: number;
  aim: number;
  launched: number;
  queue: { at: number; side: 0 | 1; angle: number }[];
  beans: Bean[];
  later: Later[];
  nextId: number;
  worn: number;
  cleared: number;
}
export interface Tally { worn: number; cleared: number; throws: number }

export interface Game {
  seed: number;
  phase: 'aim' | 'fly' | 'offer' | 'won' | 'lost';
  /** Throws made. */
  throws: number;
  /** 7 columns × 7 rows, top first. The last row is the house. */
  grid: (Aek | null)[];
  coming: Row[];
  offers: Luck[][];
  slots: Slots;
  flight: Flight | null;
  tally: Record<Key, Tally>;
  /** Picks made, for the record. */
  picks: { after: number; luck: Luck; slots: Slots }[];
  cleared: number;
  total: number;
  reached: number[];
}

export type Effect = 'spark' | 'split' | 'ring' | 'home' | 'chain' | 'burst' | 'cross' | 'vine' | 'bolt' | 'top' | 'grow' | 'jump';
/** What the page needs to draw and sound a throw. */
export type Event =
  | { e: 'throw'; side: 0 | 1; x: number; y: number }
  | { e: 'hit'; cell: number; id: number; luck: Luck; side: 0 | 1; strong: boolean; left: number; hp: number }
  | { e: 'fx'; name: Effect; side: 0 | 1; x: number; y: number; to: [number, number][]; r?: number };
