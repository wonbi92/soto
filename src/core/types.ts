/** The five lucks: 0 love, 1 wealth, 2 study, 3 health, 4 ward. */
export type Kind = 0 | 1 | 2 | 3 | 4;
export const LOVE = 0, WEALTH = 1, STUDY = 2, HEALTH = 3, WARD = 4;

export interface Piece {
  kind: Kind;
  /** Layers left: 2 for a double piece that has not been hit yet. */
  hp: number;
}
/** A luck waiting in a lane: takes up to `n` pieces of its colour. */
export interface Unit {
  kind: Kind;
  n: number;
}
export type CharmId =
  | 'tie' | 'twin' | 'crush'
  | 'coin' | 'roll' | 'gild'
  | 'streak' | 'grow' | 'pals'
  | 'post' | 'vine' | 'rest'
  | 'burst' | 'spark' | 'kite';

export interface CharmState {
  id: CharmId;
  /** Pieces gathered towards the next time it goes off. */
  count: number;
}
export interface CharmDef {
  id: CharmId;
  name: string;
  kind: Kind;
  /** The whole rule, in one sentence. */
  text: string;
  /** Pieces of its luck it gathers before it goes off. */
  every?: number;
}
export interface SpiritDef {
  name: string;
  /** Silhouette, one character per place: '.' is empty. */
  shape: string[];
  /** Row and column of the eyes. */
  eyes: [number, number][];
  steps: number;
  /** Lucks its pieces are made of. */
  colours: number;
  /** Average size of a patch of one colour. */
  patch: number;
  /** How many patches are double. */
  double: number;
  /** Range of the numbers in the lanes. */
  numbers: [number, number];
  units: number;
}

export type Status = 'play' | 'offer' | 'won' | 'lost';
export interface GameState {
  seed: number;
  status: Status;
  /** 0 is the small guided spirit, then the night's spirits. */
  spirit: number;
  width: number;
  cells: (Piece | null)[];
  /** Three queues; only the first of each can be sent. */
  lanes: Unit[][];
  steps: number;
  charms: CharmState[];
  offer: CharmId[];
  offered: number;
  lastKind: Kind | null;
  moves: number;
  /** Most pieces taken off by one move. */
  best: number;
  /** Steps that were left when each spirit fell. */
  spare: number[];
}

export type Action = { type: 'send'; lane: number } | { type: 'take'; index: number };

export interface Hit {
  cell: number;
  kind: Kind;
  /** False when only the outer layer broke. */
  fell: boolean;
}
export type GameEvent =
  /** Pieces hit at once: by the luck that was sent, or by a charm. `from` are the places that set the charm off. */
  | { type: 'hit'; by: CharmId | null; hits: Hit[]; from: number[] }
  /** A luck leaves its lane. `by` is set when a charm sent it along. */
  | { type: 'sent'; lane: number; unit: Unit; n: number; by: CharmId | null }
  | { type: 'grown'; by: CharmId; amount: number }
  | { type: 'pushed'; by: CharmId }
  | { type: 'rested'; by: CharmId }
  | { type: 'gathered'; by: CharmId; count: number }
  | { type: 'stepped'; steps: number }
  | { type: 'banished'; spirit: number }
  | { type: 'offered' }
  | { type: 'took'; id: CharmId }
  | { type: 'lost' }
  | { type: 'won' };
export type StepError = 'not-now' | 'empty-lane' | 'no-such-charm';
export interface StepResult {
  state: GameState;
  events: GameEvent[];
  error?: StepError;
}
