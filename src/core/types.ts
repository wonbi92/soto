/** Every option that can be switched per game. Fixed once a game starts. */
export interface Rules {
  rows: number;
  cols: number;
  /** `line`: a charm sits on one line. `equipped`: every owned charm fires on every clear. */
  charmMode: 'line' | 'equipped';
  /** What a spirit does when the cell below it holds a block. */
  spiritVsBlock: 'break' | 'wait' | 'sidestep';
  /** When true, lines filled by a spirit's move are cleared right away. */
  trap: boolean;
  /** Whether the gauge exists. */
  gauge: boolean;
  gaugeMax: number;
  /** Added to every spirit's period (the result is at least 1). */
  speedBonus: number;
  /** Multiplies every watch target (rounded, at least 1). */
  targetScale: number;
  freeUndos: number;
  shieldMax: number;
}

/** A row or a column of the board. */
export interface Line {
  axis: 'row' | 'col';
  index: number;
}

/** A board cell. Row 0 is where spirits appear; the last row touches the gate. */
export interface Cell {
  row: number;
  col: number;
}

/** A piece in one fixed orientation. Offsets are from the top-left of its bounding box. */
export interface PieceDef {
  id: string;
  cells: [row: number, col: number][];
}

/** A kind of spirit. It moves one cell every `period` turns. */
export interface SpiritDef {
  id: string;
  name: string;
  period: number;
}

/** Ids of the charms whose effects the engine implements. */
export type CharmId = 'love' | 'wealth' | 'study' | 'health' | 'ward';

/** Which kind of luck a charm belongs to. */
export type LuckKind = 'love' | 'wealth' | 'study' | 'health' | 'ward';

/** Display data for a charm. The effect itself lives in the engine, keyed by id. */
export interface CharmDef {
  id: CharmId;
  name: string;
  luck: LuckKind;
  effect: string;
}

/** The definitions that `createGame` looks ids up in. */
export interface Content {
  pieces: PieceDef[];
  spirits: SpiritDef[];
  charms: CharmDef[];
}

/** One entry of a watch's spawn table. `at` is a turn within the period, from 0. */
export interface SpawnEntry {
  at: number;
  col: number;
  kind: string;
}

/** A spirit that is on the board when a night starts. */
export interface StartSpirit extends Cell {
  kind: string;
}

/** One stage of a night. Its spawn table repeats until `target` spirits are banished. */
export interface Watch {
  target: number;
  period: number;
  spawns: SpawnEntry[];
}

/**
 * Rules that make charms work together. A night lists the ones it uses.
 * - `link`: when a charm fires, charms on neighbouring parallel lines fire with it, and so on along the group.
 *   (In `equipped` mode every charm fires together anyway.)
 * - `wardSweep`: a ward that fires together with another charm needs no second line, and banishes every frozen spirit
 *   on the board besides the touching ones. Wards then fire last.
 * - `wealthGauge`: a wealth charm that fires together with another charm fills the gauge by 3.
 */
export type ComboId = 'link' | 'wardSweep' | 'wealthGauge';

/** A level. */
export interface Night {
  id: string;
  name: string;
  seed: number;
  rules?: Partial<Rules>;
  /** Blocks on the board from the start. */
  blocks: [row: number, col: number][];
  /** Spirits on the board from the start, each with a full timer. They must stand on empty cells. */
  spirits?: StartSpirit[];
  /** Piece ids that can be drawn. Listing an id twice doubles its odds. */
  pieces: string[];
  /** Charm ids that can be offered. */
  charms: string[];
  /** Combination rules in force. None when missing. */
  combos?: ComboId[];
  /** When true the night opens with a charm pick: `createGame` returns a `picking` state with offers. */
  openingPick?: boolean;
  /** One to three watches. */
  watches: Watch[];
}

export type Status = 'playing' | 'picking' | 'failed' | 'won';
/** `gate`: a spirit got past the gate. `stuck`: no piece in hand fits. */
export type FailReason = 'gate' | 'stuck';

/** A spirit on the board. */
export interface Spirit {
  /** Unique within a game; stable while the spirit lives. */
  id: number;
  kind: string;
  row: number;
  col: number;
  /** Turns until it moves (1 = moves after the next placement). */
  timer: number;
  /** Turns it still skips. While above 0 the timer does not run. */
  frozen: number;
}

/** A charm the player owns. `line` is null in `equipped` mode. */
export interface OwnedCharm {
  id: CharmId;
  line: Line | null;
}

/** The whole game as plain JSON. Treat it as read-only; `step` returns a new one. */
export interface GameState {
  /** Copy of the night being played. */
  night: Night;
  rules: Rules;
  /** Copies of all piece and spirit definitions, by id. */
  defs: { pieces: Record<string, PieceDef>; spirits: Record<string, SpiritDef> };

  status: Status;
  failReason: FailReason | null;
  /** Pieces placed so far. */
  turn: number;
  /** Index of the current watch. */
  watch: number;
  /** Turns passed in the current watch. */
  watchTurn: number;
  /** Spirits banished in the current watch. */
  banished: number;
  /** Spirits banished in the whole night. */
  banishedTotal: number;

  /** `blocks[row][col]`: id of the piece the block came from, `START_BLOCK`, or null. */
  blocks: (string | null)[][];
  spirits: Spirit[];
  nextSpiritId: number;
  /** Spawns that were held up because a spirit stood in the way; retried next turn. */
  delayedSpawns: { col: number; kind: string }[];

  /** Three slots of piece ids; null once placed. */
  hand: (string | null)[];
  /** Values taken so far from the `piece` stream. */
  pieceDraws: number;
  /** Values taken so far from the `charm` stream. */
  charmDraws: number;

  /** Owned charms in the order they were gained. */
  charms: OwnedCharm[];
  /** Charms on offer; empty unless `status` is `picking`. */
  offers: CharmId[];
  coins: number;
  shield: number;
  gauge: number;
  /** Whether the next hand is revealed (see `peekNextHand`). */
  peek: boolean;

  undosLeft: number;
  /** Times the player continued after failing. */
  continues: number;
  /** State before the last `place` or `useGauge`, if it can be undone. */
  undo: UndoSnapshot | null;
}

/** The parts of the state that `undo` restores. */
export type UndoSnapshot = Omit<GameState, 'night' | 'rules' | 'defs' | 'undosLeft' | 'undo'>;

/** Everything a player can do. */
export type Action =
  | { type: 'place'; slot: 0 | 1 | 2; row: number; col: number }
  /** `offer` is an index into `state.offers`. `line` is required in `line` mode, ignored otherwise. */
  | { type: 'pickCharm'; offer: number; line?: Line }
  | { type: 'reroll' }
  | { type: 'useGauge'; axis: 'row' | 'col'; index: number }
  | { type: 'undo' }
  | { type: 'continue' };

export type ActionType = Action['type'];

/** Why an action was refused. */
export type ActionError =
  | 'unknown_action'
  | 'wrong_status'
  | 'bad_slot'
  | 'empty_slot'
  | 'cannot_place'
  | 'bad_offer'
  | 'line_required'
  | 'bad_line'
  | 'line_taken'
  | 'not_enough_coins'
  | 'gauge_off'
  | 'gauge_not_full'
  | 'line_empty'
  | 'nothing_to_undo'
  | 'no_undos_left';

/** What happened during a step, in order, for the UI to animate. */
export type GameEvent =
  | { type: 'piecePlaced'; slot: number; piece: string; cells: Cell[] }
  /** One clear event. `cells` lists every cell of the cleared lines once. */
  | { type: 'linesCleared'; source: ClearSource; lines: Line[]; cells: Cell[] }
  | { type: 'spiritBanished'; id: number; kind: string; row: number; col: number; reason: 'line' | 'charm' | 'shield' }
  /** `index` is the position in `state.charms`. */
  /** `linked`: its own line did not clear; a neighbouring charm set it off. */
  | { type: 'charmFired'; index: number; charm: CharmId; line: Line | null; linked?: true }
  /** `push` is the shove upwards after continuing. */
  | { type: 'spiritMoved'; id: number; from: Cell; to: Cell; how: 'down' | 'sidestep' | 'push' }
  | { type: 'spiritFrozen'; id: number; turns: number }
  | { type: 'spiritSpawned'; id: number; kind: string; row: number; col: number }
  | { type: 'spawnDelayed'; kind: string; col: number }
  /** `by` is the id of the spirit that broke it. */
  | { type: 'blockBroken'; row: number; col: number; by: number }
  | { type: 'shieldChanged'; from: number; to: number }
  | { type: 'gaugeChanged'; from: number; to: number }
  | { type: 'coinsChanged'; from: number; to: number }
  | { type: 'peekChanged'; on: boolean }
  /** `watch` is the index of the watch that starts now. */
  | { type: 'watchAdvanced'; watch: number }
  | { type: 'charmsOffered'; offers: CharmId[]; reroll: boolean }
  | { type: 'charmPicked'; index: number; charm: CharmId; line: Line | null }
  | { type: 'handRefilled'; hand: string[] }
  | { type: 'undone' }
  | { type: 'continued'; reason: FailReason }
  /** `spirits` are the ids that got past the gate (empty for `stuck`). */
  | { type: 'failed'; reason: FailReason; spirits: number[] }
  | { type: 'won' };

/** What caused a clear event. */
export type ClearSource = 'place' | 'trap' | 'gauge' | 'continue';

/** Result of `step`. With an `error`, `state` is the very same object that was passed in. */
export interface StepResult {
  state: GameState;
  events: GameEvent[];
  error?: ActionError;
}
