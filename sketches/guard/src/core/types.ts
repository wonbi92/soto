/** 0 연애, 1 재물, 2 공부, 3 건강, 4 액막이. */
export type Kind = 0 | 1 | 2 | 3 | 4;
/** A column of the house, and the way in through it: 0 left, 1 middle, 2 right. */
export type Lane = 0 | 1 | 2;

/** A talisman on the house. `id` is the night it was picked on, from 1. */
export interface Charm {
  id: number;
  kind: Kind;
}
/** The nine places, row by row: eaves, windows, doors. */
export type Grid = (Charm | null)[];

/** One 액. It enters the top row of its lane on beat `at` and goes one row down with every beat. */
export interface Wisp {
  lane: Lane;
  kind: Kind;
  /** `OWN`, or twice that for a big one. */
  hp: number;
  at: number;
}

/** Two neighbours. `a` and `b` are places, a < b. */
export interface Link {
  a: number;
  b: number;
  kinds: [Kind, Kind];
}

export interface NightDef {
  wisps: Wisp[];
  /** Three different lucks to pick one from on the day before. */
  offer: [Kind, Kind, Kind];
}

/** `wisp` is an index into the night's wisps, `at` a place. */
export type NightEvent =
  | { type: 'hit'; from: number; wisp: number; at: number; dmg: number; own: boolean; gone: boolean }
  | { type: 'burst'; a: number; b: number; kinds: [Kind, Kind]; cells: number[]; hits: { wisp: number; at: number; gone: boolean }[]; chain: number }
  | { type: 'leak'; wisp: number; lane: Lane; broke: boolean };

export interface NightReport {
  night: number;
  /** The house as it stood. */
  grid: Grid;
  beats: NightEvent[][];
  /** What came through, by lane and luck. The first `DOOR` of a lane are held by the door. */
  leaks: number[][];
  /** Lanes the door gave way in. */
  broken: Lane[];
  /** Work done, in 액 strength taken off, by talisman id. */
  work: Record<number, number>;
  /** The same for the bursts of each pair, by the ids of its talismans, lower first (`2-5`). */
  pairWork: Record<string, number>;
  /** How many times each kind of pair went off, by its two lucks. */
  bursts: Record<string, number>;
}

export type Status = 'day' | 'won' | 'lost';

export interface Run {
  seed: number;
  /** The coming night, from 1. */
  night: number;
  lanterns: number;
  grid: Grid;
  /** What was picked today: its place in the offer. */
  picked: number | null;
  status: Status;
  reports: NightReport[];
}

export type Action =
  /** Sticks a talisman of today's offer on an empty place; today's earlier pick goes back. */
  | { type: 'pick'; offer: number; to: number }
  /** Moves a talisman, or swaps two. */
  | { type: 'move'; from: number; to: number }
  | { type: 'night' };
