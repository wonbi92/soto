import {
  HAND_SIZE,
  allLines,
  canPlace,
  charmsSetOff,
  drawHand,
  fullLines,
  hasCombo,
  isEmpty,
  isGaugeReady,
  isLineOnBoard,
  lineCells,
  lineHas,
  linesClearedBy,
  pieceCells,
  sameLine,
  scheduledSpawns,
  spiritAt,
  spiritPeriod,
  validPlacements,
  watchTarget,
} from './queries';
import { randomInt } from './rng';
import { REROLL_COST, START_BLOCK, resolveRules, validateNight } from './rules';
import type {
  Action,
  ActionError,
  Cell,
  CharmId,
  ClearSource,
  Content,
  FailReason,
  GameEvent,
  GameState,
  Line,
  Night,
  Rules,
  Spirit,
  StepResult,
  UndoSnapshot,
} from './types';

const OFFER_COUNT = 3;
const FREEZE_TURNS = 2;
const WEALTH_COINS = 2;
const WEALTH_GAUGE = 3;
const PUSH_ROWS = 3;
const CONTINUE_LINES = 2;

/** A state being changed by the current step, and the events so far. `s` is always a private copy. */
interface Draft {
  s: GameState;
  events: GameEvent[];
  /** Set when a study charm fires, so that a refill in the same step keeps the preview on. */
  studyFired?: boolean;
}

/**
 * Starts a night. `rulesOverride` wins over the night's own rules.
 * Everything the game needs is copied into the state, so later steps need no content.
 * Throws if the night's data is invalid (see `validateNight`).
 */
export function createGame(night: Night, rulesOverride: Partial<Rules> | undefined, content: Content): GameState {
  const errors = validateNight(night, content);
  if (errors.length > 0) throw new Error(`Invalid night "${night.id}": ${errors.join('; ')}`);

  const rules = resolveRules(night, rulesOverride);
  const blocks: (string | null)[][] = Array.from({ length: rules.rows }, () => Array(rules.cols).fill(null));
  for (const [row, col] of night.blocks) {
    if (row < rules.rows && col < rules.cols) blocks[row][col] = START_BLOCK;
  }
  const speed = (kind: string) => content.spirits.find((def) => def.id === kind)!.period;
  const spirits = (night.spirits ?? [])
    .filter(({ row, col }) => row < rules.rows && col < rules.cols)
    .map(({ row, col, kind }, i): Spirit => {
      return { id: i + 1, kind, row, col, timer: Math.max(1, speed(kind) + rules.speedBonus), frozen: 0 };
    });
  const byId = <T extends { id: string }>(list: T[]): Record<string, T> =>
    Object.fromEntries(list.map((def) => [def.id, def]));

  const state: GameState = {
    night,
    rules,
    defs: { pieces: byId(content.pieces), spirits: byId(content.spirits) },
    status: 'playing',
    failReason: null,
    turn: 0,
    watch: 0,
    watchTurn: 0,
    banished: 0,
    banishedTotal: 0,
    blocks,
    spirits,
    nextSpiritId: spirits.length + 1,
    delayedSpawns: [],
    hand: Array(HAND_SIZE).fill(null),
    pieceDraws: 0,
    charmDraws: 0,
    charms: [],
    offers: [],
    coins: 0,
    shield: 0,
    gauge: 0,
    peek: false,
    undosLeft: rules.freeUndos,
    continues: 0,
    undo: null,
  };
  // The JSON round trip detaches the state from the caller's night and content objects.
  const d: Draft = { s: JSON.parse(JSON.stringify(state)) as GameState, events: [] };
  if (d.s.night.openingPick) {
    d.s.status = 'picking';
    offerCharms(d, false);
  }
  settle(d);
  return d.s;
}

/**
 * Applies one action. Never changes `state` and never throws on an illegal action:
 * that returns the same state object, no events and an `error` code.
 */
export function step(state: GameState, action: Action): StepResult {
  const d: Draft = { s: copyState(state), events: [] };
  const error = apply(d, state, action);
  if (error) return { state, events: [], error };
  if (d.s.status !== 'playing') d.s.undo = null;
  return { state: d.s, events: d.events };
}

/** Plays a list of actions from the start of a night and returns the final state. Illegal actions change nothing. */
export function replay(
  night: Night,
  rulesOverride: Partial<Rules> | undefined,
  actions: readonly Action[],
  content: Content,
): GameState {
  return actions.reduce((state, action) => step(state, action).state, createGame(night, rulesOverride, content));
}

function apply(d: Draft, before: GameState, action: Action): ActionError | undefined {
  switch (action?.type) {
    case 'place':
      return place(d, before, action.slot, action.row, action.col);
    case 'pickCharm':
      return pickCharm(d, action.offer, action.line);
    case 'reroll':
      return reroll(d);
    case 'useGauge':
      return useGauge(d, before, { axis: action.axis, index: action.index });
    case 'undo':
      return undo(d);
    case 'continue':
      return continueGame(d);
    default:
      return 'unknown_action';
  }
}

// ---- Actions ----

function place(d: Draft, before: GameState, slot: number, row: number, col: number): ActionError | undefined {
  const { s, events } = d;
  if (s.status !== 'playing') return 'wrong_status';
  if (!Number.isInteger(slot) || slot < 0 || slot >= HAND_SIZE) return 'bad_slot';
  const piece = s.hand[slot];
  if (!piece) return 'empty_slot';
  if (!canPlace(s, slot, row, col)) return 'cannot_place';

  rememberForUndo(d, before);
  s.turn++;
  const cells = pieceCells(s, piece, row, col);
  for (const c of cells) s.blocks[c.row][c.col] = piece;
  s.hand[slot] = null;
  events.push({ type: 'piecePlaced', slot, piece, cells });

  clearLines(d, linesClearedBy(s, cells), 'place');
  if (targetMet(s) && isLastWatch(s)) {
    win(d);
    return undefined;
  }

  const escaped = moveSpirits(d);
  if (s.rules.trap) clearLines(d, fullLines(s), 'trap');
  // Once the target is met the watch's remaining spawns are dropped.
  if (!targetMet(s)) {
    spawnSpirits(d);
    // A spirit that appears can fill the last gap of a line too.
    if (s.rules.trap) clearLines(d, fullLines(s), 'trap');
  }
  s.watchTurn++;

  if (escaped.length > 0) fail(d, 'gate', escaped);
  else settle(d);
  return undefined;
}

function pickCharm(d: Draft, offer: number, line: Line | undefined): ActionError | undefined {
  const { s, events } = d;
  if (s.status !== 'picking') return 'wrong_status';
  const charm = Number.isInteger(offer) ? s.offers[offer] : undefined;
  if (!charm) return 'bad_offer';
  let attached: Line | null = null;
  if (s.rules.charmMode === 'line') {
    if (!line) return 'line_required';
    if (!isLineOnBoard(s, line)) return 'bad_line';
    if (s.charms.some((c) => c.line && sameLine(c.line, line))) return 'line_taken';
    attached = { axis: line.axis, index: line.index };
  }
  s.charms.push({ id: charm, line: attached });
  s.offers = [];
  s.status = 'playing';
  events.push({ type: 'charmPicked', index: s.charms.length - 1, charm, line: attached });
  settle(d);
  return undefined;
}

function reroll(d: Draft): ActionError | undefined {
  if (d.s.status !== 'picking') return 'wrong_status';
  if (d.s.coins < REROLL_COST) return 'not_enough_coins';
  setCoins(d, d.s.coins - REROLL_COST);
  offerCharms(d, true);
  return undefined;
}

function useGauge(d: Draft, before: GameState, line: Line): ActionError | undefined {
  const { s } = d;
  if (s.status !== 'playing') return 'wrong_status';
  if (!s.rules.gauge) return 'gauge_off';
  if (!isGaugeReady(s)) return 'gauge_not_full';
  if (!isLineOnBoard(s, line)) return 'bad_line';
  if (lineCells(s, line).every((c) => isEmpty(s, c.row, c.col))) return 'line_empty';

  rememberForUndo(d, before);
  setGauge(d, 0);
  clearLines(d, [line], 'gauge');
  settle(d);
  return undefined;
}

function undo(d: Draft): ActionError | undefined {
  if (d.s.status !== 'playing') return 'wrong_status';
  if (!d.s.undo) return 'nothing_to_undo';
  if (d.s.undosLeft <= 0) return 'no_undos_left';
  d.s = { ...d.s, ...d.s.undo, undosLeft: d.s.undosLeft - 1, undo: null };
  d.events.push({ type: 'undone' });
  return undefined;
}

function continueGame(d: Draft): ActionError | undefined {
  const { s, events } = d;
  if (s.status !== 'failed' || !s.failReason) return 'wrong_status';
  const reason = s.failReason;
  s.status = 'playing';
  s.failReason = null;
  s.continues++;
  s.undo = null;
  events.push({ type: 'continued', reason });

  pushSpiritsUp(d);
  if (s.rules.gauge) setGauge(d, s.rules.gaugeMax);
  if (reason === 'stuck') clearLines(d, fullestLines(s), 'continue');
  settle(d);
  return undefined;
}

// ---- Turn parts ----

/** Clears lines as one clear event: removes blocks, banishes spirits, then fires charms. */
function clearLines(d: Draft, lines: Line[], source: ClearSource): void {
  if (lines.length === 0) return;
  const { s, events } = d;
  const cells: Cell[] = [];
  lines.forEach((line, i) => {
    for (const cell of lineCells(s, line)) {
      if (!lines.slice(0, i).some((earlier) => lineHas(earlier, cell))) cells.push(cell);
    }
  });
  events.push({ type: 'linesCleared', source, lines, cells });
  for (const c of cells) s.blocks[c.row][c.col] = null;
  for (const spirit of s.spirits.filter((sp) => lines.some((line) => lineHas(line, sp)))) banish(d, spirit, 'line');

  const fired = charmsSetOff(s, lines);
  const together = fired.length > 1;
  for (const { index, linked } of fired) {
    const charm = s.charms[index];
    events.push({ type: 'charmFired', index, charm: charm.id, line: charm.line, ...(linked && { linked }) });
    applyCharm(d, charm.id, charm.line ? [charm.line] : lines, together);
  }
}

/** `lines` are the ones the charm works from. `together`: other charms fire in the same clear. */
function applyCharm(d: Draft, charm: CharmId, lines: Line[], together: boolean): void {
  const { s, events } = d;
  const near = (distance: number) => (sp: Spirit) =>
    lines.some((line) => Math.abs(sp[line.axis] - line.index) === distance);
  switch (charm) {
    case 'love':
      for (const spirit of s.spirits.filter(near(1))) {
        spirit.frozen = FREEZE_TURNS;
        events.push({ type: 'spiritFrozen', id: spirit.id, turns: FREEZE_TURNS });
      }
      break;
    case 'wealth':
      setCoins(d, s.coins + WEALTH_COINS);
      if (together && s.rules.gauge && hasCombo(s, 'wealthGauge')) {
        setGauge(d, Math.min(s.rules.gaugeMax, s.gauge + WEALTH_GAUGE));
      }
      break;
    case 'study':
      d.studyFired = true;
      setPeek(d, true);
      break;
    case 'health':
      setShield(d, Math.min(s.rules.shieldMax, s.shield + 1));
      break;
    case 'ward':
      // Spirits on the lines themselves are already gone, so "touching" means the lines next to them.
      for (const spirit of s.spirits.filter(near(1))) banish(d, spirit, 'charm');
      if (together && hasCombo(s, 'wardSweep')) for (const spirit of s.spirits.filter((sp) => sp.frozen > 0)) banish(d, spirit, 'charm');
      break;
  }
}

/** Runs every spirit's timer and move, nearest to the gate first. Returns the ids that got past the gate. */
function moveSpirits(d: Draft): number[] {
  const { s } = d;
  const escaped: number[] = [];
  const order = [...s.spirits].sort((a, b) => b.row - a.row || a.col - b.col);
  for (const spirit of order) {
    if (spirit.frozen > 0) {
      spirit.frozen--;
      continue;
    }
    spirit.timer--;
    if (spirit.timer > 0) continue;
    spirit.timer = spiritPeriod(s, spirit.kind);

    const below = spirit.row + 1;
    if (below >= s.rules.rows) {
      if (s.shield > 0) {
        setShield(d, s.shield - 1);
        banish(d, spirit, 'shield');
      } else {
        escaped.push(spirit.id);
      }
    } else if (spiritAt(s, below, spirit.col)) {
      spirit.timer = 1;
    } else if (s.blocks[below][spirit.col] === null) {
      moveTo(d, spirit, below, spirit.col, 'down');
    } else if (s.rules.spiritVsBlock === 'break') {
      breakBlock(d, below, spirit.col, spirit.id);
      moveTo(d, spirit, below, spirit.col, 'down');
    } else {
      const side =
        s.rules.spiritVsBlock === 'sidestep'
          ? [spirit.col - 1, spirit.col + 1].find((c) => isEmpty(s, spirit.row, c) && isEmpty(s, below, c))
          : undefined;
      if (side === undefined) spirit.timer = 1;
      else moveTo(d, spirit, spirit.row, side, 'sidestep');
    }
  }
  return escaped;
}

function spawnSpirits(d: Draft): void {
  const { s, events } = d;
  const due = [...s.delayedSpawns, ...scheduledSpawns(s, s.watchTurn)];
  s.delayedSpawns = [];
  for (const { col, kind } of due) {
    if (spiritAt(s, 0, col)) {
      s.delayedSpawns.push({ col, kind });
      events.push({ type: 'spawnDelayed', kind, col });
      continue;
    }
    const id = s.nextSpiritId++;
    if (s.blocks[0][col] !== null) breakBlock(d, 0, col, id);
    s.spirits.push({ id, kind, row: 0, col, timer: spiritPeriod(s, kind), frozen: 0 });
    events.push({ type: 'spiritSpawned', id, kind, row: 0, col });
  }
}

/** Ends any action: moves on if the target is met, refills an empty hand, then checks for being stuck. */
function settle(d: Draft): void {
  const { s } = d;
  if (targetMet(s)) {
    if (isLastWatch(s)) {
      win(d);
      return;
    }
    advanceWatch(d);
  }
  if (s.hand.every((piece) => piece === null)) refillHand(d);
  if (s.status === 'playing' && !isGaugeReady(s) && validPlacements(s).every((list) => list.length === 0)) {
    fail(d, 'stuck', []);
  }
}

function advanceWatch(d: Draft): void {
  const { s, events } = d;
  s.watch++;
  s.watchTurn = 0;
  s.banished = 0;
  s.delayedSpawns = [];
  events.push({ type: 'watchAdvanced', watch: s.watch });
  // A night without charms has nothing to pick, so play simply goes on.
  if (s.night.charms.length > 0) {
    s.status = 'picking';
    offerCharms(d, false);
  }
}

function offerCharms(d: Draft, isReroll: boolean): void {
  const { s, events } = d;
  const pool = [...new Set(s.night.charms)] as CharmId[];
  const count = Math.min(OFFER_COUNT, pool.length);
  // A reroll takes charms that were not on offer first, and repeats some only when those run out.
  const shown = isReroll ? s.offers : [];
  pool.sort((a, b) => Number(shown.includes(a)) - Number(shown.includes(b)));
  const fresh = pool.filter((id) => !shown.includes(id)).length;
  for (let i = 0; i < count; i++) {
    const end = i < fresh ? fresh : pool.length;
    const j = i + randomInt(s.night.seed, 'charm', s.charmDraws++, end - i);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  s.offers = pool.slice(0, count);
  events.push({ type: 'charmsOffered', offers: [...s.offers], reroll: isReroll });
}

function refillHand(d: Draft): void {
  const { s, events } = d;
  const hand = drawHand(s, s.pieceDraws);
  s.pieceDraws += HAND_SIZE;
  s.hand = hand;
  events.push({ type: 'handRefilled', hand: [...hand] });
  // The hand just revealed has arrived, unless the preview was earned in this very step: then it is for the next one.
  if (!d.studyFired) setPeek(d, false);
}

/** Moves spirits near the gate up, farthest from the gate first. Blocks in the way are removed (no gauge gain); spirits stop them. */
function pushSpiritsUp(d: Draft): void {
  const { s } = d;
  const near = s.spirits
    .filter((sp) => sp.row >= s.rules.rows - PUSH_ROWS)
    .sort((a, b) => a.row - b.row || a.col - b.col);
  for (const spirit of near) {
    let row = spirit.row;
    while (spirit.row - row < PUSH_ROWS && row > 0 && !spiritAt(s, row - 1, spirit.col)) {
      row--;
      if (s.blocks[row][spirit.col] !== null) removeBlock(d, row, spirit.col, spirit.id);
    }
    if (row !== spirit.row) moveTo(d, spirit, row, spirit.col, 'push');
  }
}

/** The lines holding the most blocks. Ties go to rows before columns, then to the lower index. */
function fullestLines(s: GameState): Line[] {
  return allLines(s)
    .map((line) => ({ line, count: lineCells(s, line).filter((c) => s.blocks[c.row][c.col] !== null).length }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, CONTINUE_LINES)
    .map((entry) => entry.line);
}

// ---- Small changes ----

function banish(d: Draft, spirit: Spirit, reason: 'line' | 'charm' | 'shield'): void {
  const { s, events } = d;
  s.spirits = s.spirits.filter((other) => other.id !== spirit.id);
  s.banished++;
  s.banishedTotal++;
  events.push({ type: 'spiritBanished', id: spirit.id, kind: spirit.kind, row: spirit.row, col: spirit.col, reason });
}

function moveTo(d: Draft, spirit: Spirit, row: number, col: number, how: 'down' | 'sidestep' | 'push'): void {
  const from = { row: spirit.row, col: spirit.col };
  spirit.row = row;
  spirit.col = col;
  d.events.push({ type: 'spiritMoved', id: spirit.id, from, to: { row, col }, how });
}

function removeBlock(d: Draft, row: number, col: number, by: number): void {
  d.s.blocks[row][col] = null;
  d.events.push({ type: 'blockBroken', row, col, by });
}

/** A spirit breaks a block on its way down, which fills the gauge. */
function breakBlock(d: Draft, row: number, col: number, by: number): void {
  const { s } = d;
  removeBlock(d, row, col, by);
  if (s.rules.gauge) setGauge(d, Math.min(s.rules.gaugeMax, s.gauge + 1));
}

function setGauge(d: Draft, to: number): void {
  const from = d.s.gauge;
  if (from === to) return;
  d.s.gauge = to;
  d.events.push({ type: 'gaugeChanged', from, to });
}

function setShield(d: Draft, to: number): void {
  const from = d.s.shield;
  if (from === to) return;
  d.s.shield = to;
  d.events.push({ type: 'shieldChanged', from, to });
}

function setCoins(d: Draft, to: number): void {
  const from = d.s.coins;
  d.s.coins = to;
  d.events.push({ type: 'coinsChanged', from, to });
}

function setPeek(d: Draft, on: boolean): void {
  if (d.s.peek === on) return;
  d.s.peek = on;
  d.events.push({ type: 'peekChanged', on });
}

function fail(d: Draft, reason: FailReason, spirits: number[]): void {
  d.s.status = 'failed';
  d.s.failReason = reason;
  d.events.push({ type: 'failed', reason, spirits });
}

function win(d: Draft): void {
  d.s.status = 'won';
  d.events.push({ type: 'won' });
}

function targetMet(s: GameState): boolean {
  return s.banished >= watchTarget(s);
}

function isLastWatch(s: GameState): boolean {
  return s.watch === s.night.watches.length - 1;
}

function rememberForUndo(d: Draft, before: GameState): void {
  if (d.s.undosLeft <= 0) {
    d.s.undo = null;
    return;
  }
  const { night: _night, rules: _rules, defs: _defs, undosLeft: _undosLeft, undo: _undo, ...rest } = before;
  d.s.undo = rest satisfies UndoSnapshot;
}

/** Copies every part a step may change. Night, rules and definitions never change, so they are shared. */
function copyState(state: GameState): GameState {
  return {
    ...state,
    blocks: state.blocks.map((row) => [...row]),
    spirits: state.spirits.map((spirit) => ({ ...spirit })),
    delayedSpawns: [...state.delayedSpawns],
    hand: [...state.hand],
    charms: [...state.charms],
    offers: [...state.offers],
  };
}
