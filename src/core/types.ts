/** 0 연애, 1 재물, 2 공부, 3 건강, 4 액막이. */
export type Kind = 0 | 1 | 2 | 3 | 4;

/** A talisman in a lane: its colour and how many tags it takes off. */
export interface Unit {
  kind: Kind;
  share: number;
}

export interface LevelDef {
  id: number;
  /** One character per cell: a digit is a tag of that kind, `.` is open air. */
  rows: readonly string[];
  /** Three lanes, head first: `'0:8 1:7'` is a talisman of kind 0 with share 8, then one of kind 1 with share 7. */
  lanes: readonly string[];
}

/** A talisman stuck on the gate. */
export interface Stuck extends Unit {
  /** The number of the tap that played it, from 0. */
  id: number;
  left: number;
}

export type Status = 'playing' | 'won' | 'lost';

export interface GameState {
  def: LevelDef;
  /** Whether a waiting talisman catches fire when its path opens. */
  fire: boolean;
  cols: number;
  /** Row by row: the kind of the tag in the cell, or null for open air. */
  tags: (Kind | null)[];
  lanes: Unit[][];
  slots: (Stuck | null)[];
  /** Every lane tapped so far: together with `def`, `fire` and the number of slots it decides the whole state. */
  taps: number[];
  rewound: boolean;
  status: Status;
}

export type Action = { type: 'tap'; lane: number } | { type: 'rewind' };

/** `who` is always the id of the talisman concerned; `chain` counts the ignitions of the tap (0 = no fire). */
export type GameEvent =
  | { type: 'stick'; who: number; lane: number; slot: number; kind: Kind; share: number }
  | { type: 'hit'; who: number; cell: number; left: number; chain: number }
  | { type: 'burn'; who: number; cell: number; from: number; chain: number }
  /** Share left, nothing in reach. */
  | { type: 'wait'; who: number }
  | { type: 'ignite'; who: number; chain: number }
  | { type: 'resume'; who: number }
  /** `spare` is the share nobody needed any more. */
  | { type: 'leave'; who: number; spare: number }
  | { type: 'rewind'; taps: number }
  | { type: 'win' }
  | { type: 'lose' };

export interface StepResult {
  state: GameState;
  events: GameEvent[];
  error?: 'over' | 'empty' | 'no-rewind';
}
