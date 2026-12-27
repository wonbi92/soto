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
  /** The grown value; stays at its start for charms that do not grow. */
  value: number;
}

/** `dye` colours orbs that are about to fall in. */
export type Op = 'points' | 'mult' | 'times' | 'coins' | 'dye';

/** What a charm can see at the moment it fires. */
export interface FireContext {
  kind: Kind;
  /** Orbs in the path. */
  count: number;
  /** Health orbs in the path. */
  health: number;
  prevKind: Kind | null;
  /** Steps the spirit has left, before this move, and steps it has already taken. */
  steps: number;
  taken: number;
  /** Coins at this moment, with what earlier charms of the same move brought in. */
  coins: number;
  /** Coins spent during this night. */
  spent: number;
  /** Lucks of the owned charms, slot by slot. */
  charmKinds: readonly Kind[];
  /** This charm's level, with what its neighbours add. */
  level: number;
  /** This charm's grown value, already grown for this firing. */
  value: number;
  /** How many times charms have fired earlier in this move. */
  fired: number;
}

export interface CharmDef {
  id: string;
  name: string;
  seal: string;
  kind: Kind;
  /** One sentence for a level. The parts in [brackets] are the numbers a level raises. */
  text: (level: number) => string;
  start: number;
  /** Growth applied each time it fires, before its effect is read. */
  grow?: (c: FireContext) => number;
  /** Growth per level when a spirit is banished on its last step. */
  growOnLastStep?: boolean;
  /** How the grown value is shown on the slip. */
  shows?: 'mult' | 'times';
  /** Makes health orbs link with every luck. */
  bridges?: boolean;
  /** Can be offered before the first spirit, because it works alone. */
  opener?: boolean;
  effect:
    | { op: Op; value: (c: FireContext) => number }
    /** Adds to the multiplier and fires the charm in another slot once more. Never another charm of this sort. */
    | { op: 'again'; mult: (level: number) => number; target: (slot: number) => number };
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
  op: Op | 'again';
  value: number;
  /** Running numbers right after this firing. */
  points: number;
  mult: number;
  coins: number;
  /** The charm's grown value after this firing. */
  grown: number;
}

export interface Breakdown {
  kind: Kind;
  count: number;
  basePoints: number;
  fires: Fire[];
  points: number;
  mult: number;
  total: number;
  coins: number;
  /** How many of the orbs that fall in next take the luck of this move. */
  dye: number;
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
  spent: number;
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
  | { type: 'grew'; slot: number; value: number }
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
