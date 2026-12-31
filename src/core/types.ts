/** 0 연애, 1 재물, 2 공부, 3 건강, 4 액막이. */
export type Kind = 0 | 1 | 2 | 3 | 4;

/** A talisman of the tray: its colour and how many tags it takes off. */
export interface Talisman {
  /** Its place in the tray, from 0; it keeps it for the whole level. */
  id: number;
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
  /** Every talisman there is, in the open: `'0:8 1:7'` is one of kind 0 with share 8 and one of kind 1 with share 7. */
  tray: string;
}

/** One talisman of a line that was lit, and what it did. */
export interface Link extends Talisman {
  /** Whose fire it burned with: its own luck, then that of the one to its left when that is another. Empty for the first: it has no fire. */
  shapes: Kind[];
  peeled: number;
  burned: number;
}

/** A line that was lit. The history of the level is a list of these. */
export interface Lit {
  room: number;
  /** As it was laid, left to right. Together with the room it is all it takes to play it again. */
  ids: number[];
  /** Those that acted. They are spent, whatever was left of their share. */
  links: Link[];
  /** The line stopped at a talisman of this colour: it and the ones after it went back to the tray. */
  broke: Kind | null;
}

export type Status = 'playing' | 'won' | 'lost';

export interface GameState {
  def: LevelDef;
  cols: number;
  /** Row by row. */
  tags: Cell[];
  /** What is left to lay. */
  tray: Talisman[];
  lines: Lit[];
  /** How many more lines can be taken back. */
  undos: number;
  /** The magpie has brought one talisman more. */
  gift: boolean;
  status: Status;
}

export type Action = { type: 'light'; room: number; ids: number[] } | { type: 'undo' };

/** `who` is always the id of the talisman concerned; `link` is its place in the line, from 0. Only links after the first are on fire. */
export type GameEvent =
  | { type: 'link'; who: number; link: number; kind: Kind; shapes: Kind[] }
  | { type: 'hit'; who: number; cell: number; left: number; link: number }
  | { type: 'burn'; who: number; cell: number; from: number; link: number }
  /** Spent. `spare` is the share that is gone unused. */
  | { type: 'leave'; who: number; spare: number }
  /** Nothing of its colour is exposed in the room. `cell` is the nearest buried tag of that colour; null when the room has none at all. */
  | { type: 'break'; who: number; link: number; kind: Kind; cell: number | null; back: number[] }
  | { type: 'undo' }
  | { type: 'win' }
  | { type: 'lose' };

export interface StepResult {
  state: GameState;
  events: GameEvent[];
  /** `cold`: the first talisman has nothing to take off in this room. */
  error?: 'over' | 'line' | 'cold' | 'no-undo';
}
