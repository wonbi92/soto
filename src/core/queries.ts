import { randomInt } from './rng';
import { REROLL_COST } from './rules';
import type { ActionType, Cell, ComboId, GameState, Line, SpawnEntry, Spirit } from './types';

/** Number of piece slots in a hand. */
export const HAND_SIZE = 3;

/** The spirit standing on a cell, if any. */
export function spiritAt(state: GameState, row: number, col: number): Spirit | undefined {
  return state.spirits.find((s) => s.row === row && s.col === col);
}

/** Whether a cell is on the board and holds neither a block nor a spirit. */
export function isEmpty(state: GameState, row: number, col: number): boolean {
  return state.blocks[row]?.[col] === null && !spiritAt(state, row, col);
}

/** The board cells a piece covers when its bounding box's top-left is at (row, col). May lie outside the board. */
export function pieceCells(state: GameState, piece: string, row: number, col: number): Cell[] {
  return state.defs.pieces[piece].cells.map(([r, c]) => ({ row: row + r, col: col + c }));
}

/** Whether the piece in a hand slot fits at (row, col). Looks at the board only, not at `status`. */
export function canPlace(state: GameState, slot: number, row: number, col: number): boolean {
  const piece = state.hand[slot];
  return !!piece && pieceCells(state, piece, row, col).every((c) => isEmpty(state, c.row, c.col));
}

/** For each hand slot, every (row, col) where its piece fits. An empty slot gives an empty list. */
export function validPlacements(state: GameState): Cell[][] {
  const free = state.blocks.map((cells) => cells.map((block) => block === null));
  for (const s of state.spirits) free[s.row][s.col] = false;
  return state.hand.map((piece) => {
    const found: Cell[] = [];
    if (!piece) return found;
    const { cells } = state.defs.pieces[piece];
    for (let row = 0; row < state.rules.rows; row++) {
      for (let col = 0; col < state.rules.cols; col++) {
        if (cells.every(([r, c]) => free[row + r]?.[col + c])) found.push({ row, col });
      }
    }
    return found;
  });
}

/** All rows, then all columns. */
export function allLines(state: GameState): Line[] {
  const { rows, cols } = state.rules;
  return [
    ...Array.from({ length: rows }, (_, index): Line => ({ axis: 'row', index })),
    ...Array.from({ length: cols }, (_, index): Line => ({ axis: 'col', index })),
  ];
}

/** Whether two lines are the same line. */
export function sameLine(a: Line, b: Line): boolean {
  return a.axis === b.axis && a.index === b.index;
}

/** Whether a line contains a cell. */
export function lineHas(line: Line, cell: Cell): boolean {
  return cell[line.axis] === line.index;
}

/** Whether a line lies on the board. */
export function isLineOnBoard(state: GameState, line: Line): boolean {
  const size = line.axis === 'row' ? state.rules.rows : line.axis === 'col' ? state.rules.cols : 0;
  return Number.isInteger(line.index) && line.index >= 0 && line.index < size;
}

/** The cells of a line, from top or left. */
export function lineCells(state: GameState, line: Line): Cell[] {
  return line.axis === 'row'
    ? Array.from({ length: state.rules.cols }, (_, col) => ({ row: line.index, col }))
    : Array.from({ length: state.rules.rows }, (_, row) => ({ row, col: line.index }));
}

/** Lines with no empty cell, optionally pretending that `extra` cells are filled too. */
export function fullLines(state: GameState, extra: Cell[] = []): Line[] {
  const filled = state.blocks.map((cells) => cells.map((block) => block !== null));
  for (const c of [...state.spirits, ...extra]) filled[c.row][c.col] = true;
  return allLines(state).filter((line) => lineCells(state, line).every((c) => filled[c.row][c.col]));
}

/** The lines that placing `cells` clears: every full line with the trap on, only lines the piece touches with it off. */
export function linesClearedBy(state: GameState, cells: Cell[]): Line[] {
  const lines = fullLines(state, cells);
  return state.rules.trap ? lines : lines.filter((line) => cells.some((c) => lineHas(line, c)));
}

/** The lines that would clear if a hand slot were placed at (row, col). Empty when it does not fit. */
export function previewClear(state: GameState, slot: number, row: number, col: number): Line[] {
  if (!canPlace(state, slot, row, col)) return [];
  return linesClearedBy(state, pieceCells(state, state.hand[slot]!, row, col));
}

/** Whether a combination rule is in force tonight. */
export function hasCombo(state: GameState, id: ComboId): boolean {
  return state.night.combos?.includes(id) ?? false;
}

/**
 * Which owned charms go off when `lines` clear as one event, as indexes into `state.charms` in the order they fire.
 * `linked` ones are set off by a neighbour rather than by their own line.
 */
export function charmsSetOff(state: GameState, lines: Line[]): { index: number; linked: boolean }[] {
  if (lines.length === 0) return [];
  const direct = state.charms.map(({ line }) => !line || lines.some((cleared) => sameLine(cleared, line)));
  const reached = [...direct];
  if (hasCombo(state, 'link')) {
    // Spread along neighbouring lines until nothing new is reached.
    for (let grown = true; grown; ) {
      grown = false;
      state.charms.forEach(({ line }, i) => {
        if (reached[i] || !line) return;
        reached[i] = state.charms.some(
          (other, j) => reached[j] && other.line?.axis === line.axis && Math.abs(other.line.index - line.index) === 1,
        );
        grown ||= reached[i];
      });
    }
  }
  const fired = state.charms.map((charm, index) => ({ index, charm, linked: !direct[index] })).filter((c) => reached[c.index]);
  const sweep = hasCombo(state, 'wardSweep');
  if (sweep) fired.sort((a, b) => Number(a.charm.id === 'ward') - Number(b.charm.id === 'ward'));
  return fired
    .filter(({ charm }) => charm.id !== 'ward' || lines.length >= 2 || (sweep && fired.length > 1))
    .map(({ index, linked }) => ({ index, linked }));
}

/** Lines a new charm can be attached to in `line` mode. */
export function openCharmLines(state: GameState): Line[] {
  return allLines(state).filter((line) => !state.charms.some((c) => c.line && sameLine(c.line, line)));
}

/** Spirits to banish in a watch (the current one by default), after `targetScale`. */
export function watchTarget(state: GameState, watch: number = state.watch): number {
  return Math.max(1, Math.round(state.night.watches[watch].target * state.rules.targetScale));
}

/** Turns between moves for a kind of spirit, after `speedBonus`. */
export function spiritPeriod(state: GameState, kind: string): number {
  return Math.max(1, state.defs.spirits[kind].period + state.rules.speedBonus);
}

/** Spawn table entries due on a given turn of the current watch. Columns wrap when the board is narrower than the night expects. */
export function scheduledSpawns(state: GameState, watchTurn: number): SpawnEntry[] {
  const watch = state.night.watches[state.watch];
  return watch.spawns
    .filter((s) => s.at === watchTurn % watch.period)
    .map((s) => ({ ...s, col: s.col % state.rules.cols }));
}

/** A coming spawn. `inTurns` 1 means it appears at the end of the next placement. */
export interface UpcomingSpawn {
  inTurns: number;
  col: number;
  kind: string;
}

/**
 * The next `count` spawns of the current watch, soonest first, held-up ones included.
 * They are dropped if the watch's target is met first, and slip a turn if a spirit blocks the cell.
 */
export function upcomingSpawns(state: GameState, count = 3): UpcomingSpawn[] {
  const found: UpcomingSpawn[] = state.delayedSpawns.map((s) => ({ inTurns: 1, col: s.col, kind: s.kind }));
  const horizon = state.night.watches[state.watch].period * (count + 1);
  for (let i = 0; i < horizon && found.length < count; i++) {
    for (const s of scheduledSpawns(state, state.watchTurn + i)) found.push({ inTurns: i + 1, col: s.col, kind: s.kind });
  }
  return found.slice(0, count);
}

/** The piece ids of the hand that starts at a given position of the piece stream. */
export function drawHand(state: GameState, from: number): string[] {
  const { seed, pieces } = state.night;
  return Array.from({ length: HAND_SIZE }, (_, i) => pieces[randomInt(seed, 'piece', from + i, pieces.length)]);
}

/** The next hand if a study charm has revealed it, otherwise null. */
export function peekNextHand(state: GameState): string[] | null {
  return state.peek ? drawHand(state, state.pieceDraws) : null;
}

/** Whether the gauge is on and full. */
export function isGaugeReady(state: GameState): boolean {
  return state.rules.gauge && state.gauge >= state.rules.gaugeMax;
}

/** The kinds of action that have at least one legal form right now. */
export function legalActionTypes(state: GameState): ActionType[] {
  switch (state.status) {
    case 'playing': {
      const types: ActionType[] = [];
      if (validPlacements(state).some((list) => list.length > 0)) types.push('place');
      if (isGaugeReady(state)) types.push('useGauge');
      if (state.undo && state.undosLeft > 0) types.push('undo');
      return types;
    }
    case 'picking':
      return state.coins >= REROLL_COST ? ['pickCharm', 'reroll'] : ['pickCharm'];
    case 'failed':
      return ['continue'];
    case 'won':
      return [];
  }
}
