/** The five lucks: love, wealth, study, health, ward. An orb is an index into this list. */
export const KINDS = ['love', 'wealth', 'study', 'health', 'ward'] as const;
export type KindId = (typeof KINDS)[number];
export type Kind = 0 | 1 | 2 | 3 | 4;

export const COLS = 6;
export const ROWS = 6;
export const CELLS = COLS * ROWS;
export const MIN_PATH = 3;
export const MAX_CHARMS = 5;
export const ORB_POINTS = 10;

export interface CharmState {
  id: string;
  /** Grows by one each time the same charm is taken again. */
  level: number;
  /** What it has grown by firing; 0 for charms that do not grow. */
  value: number;
}

/** Which number a charm changes. `again` fires another charm once more, `bridge` lets health orbs link with every luck. */
export type Op = 'points' | 'mult' | 'times' | 'coins' | 'again' | 'bridge';

/** The one thing a charm waits for. All of these can be seen on the screen. */
export type Trigger =
  /** Per linked orb of a luck. */
  | { on: 'orbs'; kind: Kind }
  /** Linking a luck at all. */
  | { on: 'luck'; kind: Kind }
  /** Per linked orb of any luck. */
  | { on: 'every' }
  | { on: 'length'; min: number }
  /** The same luck as the move before. */
  | { on: 'same' }
  /** Per coin held. */
  | { on: 'coins' }
  | { on: 'rich'; min: number }
  /** The spirit stands one step before the gate. */
  | { on: 'last' }
  /** Per step the spirit has taken. */
  | { on: 'steps' }
  /** Per charm to the left. */
  | { on: 'left' }
  /** The next charm to the right. */
  | { on: 'right' }
  /** The leftmost charm. */
  | { on: 'first' }
  /** Per health orb that links other lucks. */
  | { on: 'bridge' };

/** Why a charm does not fire for a path. */
export type Miss =
  | { why: 'luck'; kind: Kind }
  | { why: 'length'; need: number; have: number }
  | { why: 'coins'; need: number; have: number }
  | { why: 'same'; prev: Kind | null }
  | { why: 'last' }
  | { why: 'steps' }
  | { why: 'left' }
  | { why: 'right' }
  /** The charm it would repeat does not fire either. */
  | { why: 'quiet' }
  /** It is the leftmost charm itself. */
  | { why: 'self' }
  | { why: 'bridge' };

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
  /** Can be offered before the first spirit, if the board has a move that fires it. */
  opener?: boolean;
}

export interface SpiritDef {
  name: string;
  luck: number;
  steps: number;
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

export interface Breakdown {
  kind: Kind;
  count: number;
  health: number;
  basePoints: number;
  fires: Fire[];
  /** For each slot that stays quiet, why. */
  misses: (Miss | null)[];
  points: number;
  mult: number;
  total: number;
  coins: number;
  /** Grown values of all charms after the move. */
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
  status: Status;
  /** Row by row from the top-left. */
  board: Kind[];
  /** Stream positions. */
  drawn: number;
  shuffled: number;
  offered: number;
  /** The spirit on the path, or the one that comes after the stall. */
  spirit: number;
  /** What is left of the spirit's 액. */
  left: number;
  steps: number;
  charms: CharmState[];
  coins: number;
  prevKind: Kind | null;
  moves: number;
  stall: Stall | null;
  best: BestMove | null;
}

export type Action =
  | { type: 'move'; path: number[] }
  /** Takes the charm out of slot `from` and puts it in at slot `to`. */
  | { type: 'order'; from: number; to: number }
  /** Takes a charm from the stall. `replace` is the slot to give up, required for a new charm when the row is full. */
  | { type: 'take'; index: number; replace?: number }
  | { type: 'reroll' }
  | { type: 'leave' };

export type GameEvent =
  | { type: 'scored'; path: number[]; breakdown: Breakdown }
  | { type: 'hit'; from: number; to: number }
  | { type: 'stepped'; steps: number }
  | { type: 'banished'; spirit: number; coins: number; stepsLeft: number }
  /** For each cell, how many rows its orb fell. */
  | { type: 'refilled'; falls: number[] }
  | { type: 'shuffled' }
  | { type: 'offered'; offer: string[] }
  | { type: 'took'; id: string; slot: number; upgraded: boolean; cost: number; sentAway: string | null }
  | { type: 'left'; coins: number }
  | { type: 'won' }
  | { type: 'lost' };

export type ActionError = 'not-now' | 'bad-path' | 'bad-slot' | 'no-coins';

export interface StepResult {
  state: GameState;
  events: GameEvent[];
  error?: ActionError;
}
