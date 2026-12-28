/** The five lucks: love, wealth, study, health, ward. An orb is an index into this list. */
export const KINDS = ['love', 'wealth', 'study', 'health', 'ward'] as const;
export type KindId = (typeof KINDS)[number];
export type Kind = 0 | 1 | 2 | 3 | 4;
export const HEALTH: Kind = 3;

/** `hand`: the player chooses which orbs go out. `watch`: they go out in a known order while the player looks on. */
export type Mode = 'hand' | 'watch';

/** The charm box is a square of this many cells a side. */
export const SIDE = 3;
export const CELLS = SIDE * SIDE;
export const ORB_POINTS = 10;

export interface CharmState {
  id: string;
  /** Grows by one each time the same charm is taken again. */
  level: number;
  /** What it has grown by firing; 0 for charms that do not grow. */
  value: number;
}
/** Nine cells in reading order. Charms fire in this order. */
export type Box = (CharmState | null)[];

/** Which number a charm changes. `again` fires another charm once more, `bridge` lets health orbs go out with every luck. */
export type Op = 'points' | 'mult' | 'times' | 'coins' | 'again' | 'bridge';

/** The one thing a charm waits for. All of these can be seen on the screen. */
export type Trigger =
  /** Per orb of a luck that goes out. */
  | { on: 'orbs'; kind: Kind }
  /** Orbs of a luck going out at all. */
  | { on: 'luck'; kind: Kind }
  /** Per orb of any luck. */
  | { on: 'every' }
  | { on: 'count'; min: number }
  /** The same luck as the move before. */
  | { on: 'same' }
  /** Per coin held. */
  | { on: 'coins' }
  | { on: 'rich'; min: number }
  /** The spirit stands one step before the gate. */
  | { on: 'last' }
  /** Per step the spirit has taken. */
  | { on: 'steps' }
  /** Per health orb that goes out with another luck. */
  | { on: 'bridge' }
  /** The charm in the cell to the right. */
  | { on: 'right' }
  /** The charm in the cell below. */
  | { on: 'below' }
  /** The charm in the cell above has fired in this move. */
  | { on: 'above' }
  /** Per charm in the four cells around. */
  | { on: 'touch' }
  /** Per empty cell among the four around. */
  | { on: 'gaps' }
  /** All three cells of its line hold a charm. */
  | { on: 'line' };

/** Why a charm does not fire. */
export type Miss =
  | { why: 'luck'; kind: Kind }
  | { why: 'count'; need: number; have: number }
  | { why: 'coins'; need: number; have: number }
  | { why: 'same'; prev: Kind | null }
  | { why: 'last' }
  | { why: 'steps' }
  | { why: 'bridge' }
  /** Nothing in the cell it points at. */
  | { why: 'right' }
  | { why: 'below' }
  | { why: 'above' }
  /** The charm it points at does not fire either. */
  | { why: 'quiet' }
  | { why: 'touch' }
  | { why: 'gaps' }
  | { why: 'line'; have: number };

/** One trigger, one effect. */
export interface CharmDef {
  id: string;
  name: string;
  trigger: Trigger;
  op: Op;
  /** The number on a fresh slip. */
  base: number;
  /** What each further level adds to it; 0 means the charm cannot be upgraded and is not offered again. */
  up: number;
  /** What a move in which it fired adds to it afterwards. */
  grow?: number;
  /** One short line for the number that applies now. */
  text: (amount: number) => string;
  /** Can be offered before the first spirit, if one of the first moves fires it. */
  opener?: boolean;
  /** Only makes sense in this mode. */
  mode?: Mode;
}

export interface SpiritDef {
  name: string;
  luck: Record<Mode, number>;
  steps: number;
}

/** What goes out in one move. `health` counts the health orbs among `count`. */
export interface Group {
  kind: Kind;
  count: number;
  health: number;
}

export interface Fire {
  slot: number;
  /** The slot of the charm that made this one fire again, or null for its own turn. */
  via: number | null;
  op: Op;
  /** The number on the slip as it fired. */
  amount: number;
  /** How many times the trigger counted; 1 for a plain condition. */
  units: number;
  /** What was applied: units × amount for a sum, the amount itself otherwise. */
  value: number;
  /** Running numbers right before and after this firing. */
  before: { points: number; mult: number; coins: number };
  points: number;
  mult: number;
  coins: number;
}

export interface Breakdown extends Group {
  basePoints: number;
  fires: Fire[];
  /** For each cell whose charm stays quiet, why. */
  misses: (Miss | null)[];
  points: number;
  mult: number;
  total: number;
  coins: number;
  /** Grown values per cell after the move. */
  values: number[];
}

export type Status = 'stall' | 'play' | 'won' | 'lost';

export interface BestMove {
  total: number;
  points: number;
  mult: number;
  kind: Kind;
  count: number;
}

export interface Stall {
  /** Charm ids; null where one was taken. */
  offer: (string | null)[];
  /** Whether the free charm is still to be taken. */
  free: boolean;
  rerolls: number;
}

export interface GameState {
  seed: number;
  mode: Mode;
  status: Status;
  /** Orbs held, oldest first. Empty in `watch`. */
  hand: Kind[];
  /** The next orbs to come in, in order. Empty in `watch`. */
  queue: Kind[];
  /** What goes out at each step of the spirit on the path. Empty in `hand`. */
  plan: Group[];
  /** Stream positions. */
  drawn: number;
  offered: number;
  /** The spirit on the path, or the one that comes after the stall. */
  spirit: number;
  /** What is left of the spirit's 액. */
  left: number;
  steps: number;
  box: Box;
  coins: number;
  prevKind: Kind | null;
  moves: number;
  stall: Stall | null;
  best: BestMove | null;
}

export type Action =
  /** `hand`: sends out every orb of one luck. */
  | { type: 'play'; kind: Kind }
  /** `watch`: the next group goes out. After the first one the box is fixed until the spirit is gone. */
  | { type: 'next' }
  /** Moves the charm in cell `from` to cell `to`; a charm there changes places with it. */
  | { type: 'swap'; from: number; to: number }
  /** Takes a charm from the stall. `slot` is an empty cell to put it in, or in a full box the charm to send away. */
  | { type: 'take'; index: number; slot?: number }
  | { type: 'reroll' }
  | { type: 'leave' };

export type GameEvent =
  | { type: 'scored'; breakdown: Breakdown }
  | { type: 'hit'; from: number; to: number }
  | { type: 'stepped'; steps: number }
  | { type: 'banished'; spirit: number; coins: number; stepsLeft: number }
  /** The orbs that came into the hand. */
  | { type: 'refilled'; orbs: Kind[] }
  | { type: 'offered'; offer: string[] }
  | { type: 'took'; id: string; slot: number; upgraded: boolean; cost: number; sentAway: string | null }
  | { type: 'left'; coins: number }
  | { type: 'won' }
  | { type: 'lost' };

export type ActionError = 'not-now' | 'no-orbs' | 'bad-slot' | 'no-coins';

export interface StepResult {
  state: GameState;
  events: GameEvent[];
  error?: ActionError;
}
