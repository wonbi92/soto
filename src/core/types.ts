/** 0 연애, 1 재물, 2 공부, 3 건강, 4 액막이. */
export type Kind = 0 | 1 | 2 | 3 | 4;

/** A talisman in a lane: its colour and how many tags it takes off. */
export interface Unit {
  kind: Kind;
  share: number;
}

/** What a cell holds: a tag, open air (null), or a beam. */
export type Cell = Kind | null | typeof BEAM;
/** Part of the house, not a tag: nothing takes it away, no air comes through it and no fire crosses it. */
export const BEAM = -1;

export interface LevelDef {
  id: number;
  /** One character per cell: a digit is a tag of that kind, `.` is open air, `#` is a beam. Beams split the house into rooms. */
  rows: readonly string[];
  /** Three lanes, head first: `'0:8 1:7'` is a talisman of kind 0 with share 8, then one of kind 1 with share 7. */
  lanes: readonly string[];
}

/** A talisman stuck on the gate. */
export interface Stuck extends Unit {
  /** The how-manieth talisman to leave the lanes, from 0. */
  id: number;
  left: number;
}

export type Loss = 'full' | 'out';
export type Status = 'playing' | 'won' | 'lost';

export interface GameState {
  def: LevelDef;
  cols: number;
  /** Row by row. */
  tags: Cell[];
  lanes: Unit[][];
  slots: (Stuck | null)[];
  /** Every lane tapped so far: together with `def`, the number of slots and `gift` it decides the whole state. */
  taps: number[];
  /** Talismans that have left the lanes for the gate, tapped or drawn in by fire. */
  played: number;
  rewound: boolean;
  /** The magpie has brought one talisman more. */
  gift: boolean;
  status: Status;
}

export type Action = { type: 'tap'; lane: number } | { type: 'rewind' };

/** `who` is always the id of the talisman concerned; `chain` counts the ignitions of the tap (0 = no fire). */
export type GameEvent =
  | { type: 'stick'; who: number; lane: number; slot: number; kind: Kind; share: number }
  /** Fire uncovered `cell`, and the head of a lane with that colour comes to the gate by itself. It burns at once; `by` uncovered the tag. */
  | { type: 'join'; who: number; lane: number; slot: number; kind: Kind; share: number; cell: number; by: number }
  | { type: 'hit'; who: number; cell: number; left: number; chain: number }
  | { type: 'burn'; who: number; cell: number; from: number; chain: number }
  /** Share left, nothing in reach. */
  | { type: 'wait'; who: number }
  /** `shapes` is whose fire it burns with: its own luck, then that of the talisman whose fire lit it (`by`) when that is another luck. */
  | { type: 'ignite'; who: number; chain: number; shapes: Kind[]; by: number | null }
  /** `spare` is the share nobody needed any more. */
  | { type: 'leave'; who: number; spare: number }
  /** The head of a lane has no tag left on the house: it goes away unplayed. */
  | { type: 'discard'; lane: number; kind: Kind; share: number }
  | { type: 'rewind'; taps: number }
  | { type: 'win' }
  /** full: every slot holds a waiting talisman. out: tags are left, but no talisman. */
  | { type: 'lose'; why: Loss };

export interface StepResult {
  state: GameState;
  events: GameEvent[];
  error?: 'over' | 'empty' | 'no-rewind';
}
