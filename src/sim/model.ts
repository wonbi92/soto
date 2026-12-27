/**
 * A compact copy of the turn rules, used only for the bots' search. The engine's `step` copies a full
 * game state and records events, which is too slow for thousands of looks ahead per placement.
 * The real game is always played with the engine; tests/sim.test.ts checks that both agree.
 */
import { hasCombo, scheduledSpawns, spiritPeriod, watchTarget } from '../core/queries';
import type { CharmId, ComboId, GameState, Line } from '../core';

/** A piece as one bit mask per row. Bit `n` is column `n`. */
export interface Shape {
  masks: number[];
  height: number;
  width: number;
}

export interface ModelSpirit {
  row: number;
  col: number;
  timer: number;
  frozen: number;
  period: number;
}

interface ModelSpawn {
  col: number;
  period: number;
}

/** What never changes while the bot thinks. */
export interface ModelContext {
  rows: number;
  cols: number;
  /** Mask of a full row. */
  full: number;
  trap: boolean;
  vsBlock: 'break' | 'wait' | 'sidestep';
  gaugeMax: number;
  shieldMax: number;
  charms: { id: CharmId; line: Line | null }[];
  /** For each charm, a mask of the charms on neighbouring lines. */
  neighbours: number[];
  combos: Record<ComboId, boolean>;
  watches: { target: number; period: number; spawns: ModelSpawn[][] }[];
}

export interface Model {
  /** Block masks, one per row. */
  blocks: number[];
  spirits: ModelSpirit[];
  delayed: ModelSpawn[];
  gauge: number;
  shield: number;
  coins: number;
  peek: boolean;
  watch: number;
  watchTurn: number;
  banished: number;
  total: number;
  status: 'open' | 'won' | 'gate';
  /** Lines cleared since the search began. */
  lines: number;
  /** Spirits banished by the trap since the search began. */
  trapped: number;
  /** Charm fires by kind since the search began. */
  fires: Record<CharmId, number>;
}

export function shapeOf(cells: readonly (readonly [number, number])[]): Shape {
  const masks: number[] = [];
  for (const [row, col] of cells) masks[row] = (masks[row] ?? 0) | (1 << col);
  return { masks, height: masks.length, width: 1 + Math.max(...cells.map((c) => c[1])) };
}

export function contextOf(state: GameState): ModelContext {
  const { rules } = state;
  return {
    rows: rules.rows,
    cols: rules.cols,
    full: (1 << rules.cols) - 1,
    trap: rules.trap,
    vsBlock: rules.spiritVsBlock,
    gaugeMax: rules.gauge ? rules.gaugeMax : 0,
    shieldMax: rules.shieldMax,
    charms: state.charms,
    neighbours: state.charms.map(({ line }) =>
      state.charms.reduce(
        (mask, other, i) =>
          line && other.line?.axis === line.axis && Math.abs(other.line.index - line.index) === 1 ? mask | (1 << i) : mask,
        0,
      ),
    ),
    combos: {
      link: hasCombo(state, 'link'),
      wardSweep: hasCombo(state, 'wardSweep'),
      wealthGauge: hasCombo(state, 'wealthGauge'),
    },
    watches: state.night.watches.map((watch, index) => ({
      target: watchTarget(state, index),
      period: watch.period,
      spawns: Array.from({ length: watch.period }, (_, turn) =>
        scheduledSpawns({ ...state, watch: index }, turn).map((s) => ({ col: s.col, period: spiritPeriod(state, s.kind) })),
      ),
    })),
  };
}

export function modelOf(state: GameState): Model {
  return {
    blocks: state.blocks.map((row) => row.reduce((mask, block, col) => (block === null ? mask : mask | (1 << col)), 0)),
    spirits: state.spirits.map((s) => ({
      row: s.row,
      col: s.col,
      timer: s.timer,
      frozen: s.frozen,
      period: spiritPeriod(state, s.kind),
    })),
    delayed: state.delayedSpawns.map((s) => ({ col: s.col, period: spiritPeriod(state, s.kind) })),
    gauge: state.gauge,
    shield: state.shield,
    coins: state.coins,
    peek: state.peek,
    watch: state.watch,
    watchTurn: state.watchTurn,
    banished: state.banished,
    total: state.banishedTotal,
    status: 'open',
    lines: 0,
    trapped: 0,
    fires: { love: 0, wealth: 0, study: 0, health: 0, ward: 0 },
  };
}

function copy(m: Model): Model {
  return { ...m, blocks: m.blocks.slice(), spirits: m.spirits.map((s) => ({ ...s })), delayed: m.delayed.slice(), fires: { ...m.fires } };
}

/** Row masks with blocks and spirits together. */
export function occupied(m: Model): number[] {
  const masks = m.blocks.slice();
  for (const s of m.spirits) masks[s.row] |= 1 << s.col;
  return masks;
}

/** Every top-left cell where a shape fits. */
export function fits(ctx: ModelContext, masks: number[], shape: Shape, visit: (row: number, col: number) => void): void {
  for (let row = 0; row + shape.height <= ctx.rows; row++) {
    for (let col = 0; col + shape.width <= ctx.cols; col++) {
      let free = true;
      for (let i = 0; i < shape.height && free; i++) free = (masks[row + i] & (shape.masks[i] << col)) === 0;
      if (free) visit(row, col);
    }
  }
}

/** Number of places where a shape fits. */
export function countFits(ctx: ModelContext, masks: number[], shape: Shape): number {
  let count = 0;
  const { masks: rows, height, width } = shape;
  const range = (1 << (ctx.cols - width + 1)) - 1;
  for (let row = 0; row + height <= ctx.rows; row++) {
    let open = range;
    for (let i = 0; i < height && open !== 0; i++) {
      const free = ~masks[row + i] & ctx.full;
      for (let col = 0, bits = rows[i]; bits !== 0; col++, bits >>= 1) if (bits & 1) open &= free >> col;
    }
    for (; open !== 0; open &= open - 1) count++;
  }
  return count;
}

/** The turn that follows placing a shape at (row, col), which must fit. */
export function placeShape(ctx: ModelContext, before: Model, shape: Shape, row: number, col: number): Model {
  const m = copy(before);
  let colsTouched = 0;
  for (let i = 0; i < shape.height; i++) {
    m.blocks[row + i] |= shape.masks[i] << col;
    colsTouched |= shape.masks[i] << col;
  }
  clearFull(ctx, m, false, ctx.trap ? undefined : { from: row, to: row + shape.height - 1, cols: colsTouched });
  if (targetMet(ctx, m) && m.watch === ctx.watches.length - 1) {
    m.status = 'won';
    return m;
  }
  const escaped = moveSpirits(ctx, m);
  if (ctx.trap) clearFull(ctx, m, true);
  if (!targetMet(ctx, m)) {
    spawn(ctx, m);
    if (ctx.trap) clearFull(ctx, m, true);
  }
  m.watchTurn++;
  if (escaped) m.status = 'gate';
  else settle(ctx, m);
  return m;
}

/** The state after spending the gauge on a line, or null if the line is empty. */
export function spendGauge(ctx: ModelContext, before: Model, line: Line): Model | null {
  const masks = occupied(before);
  const any = line.axis === 'row' ? masks[line.index] !== 0 : masks.some((mask) => mask & (1 << line.index));
  if (!any) return null;
  const m = copy(before);
  m.gauge = 0;
  clear(ctx, m, line.axis === 'row' ? 1 << line.index : 0, line.axis === 'col' ? 1 << line.index : 0, false);
  settle(ctx, m);
  return m;
}

function targetMet(ctx: ModelContext, m: Model): boolean {
  return m.banished >= ctx.watches[m.watch].target;
}

function settle(ctx: ModelContext, m: Model): void {
  if (!targetMet(ctx, m)) return;
  if (m.watch === ctx.watches.length - 1) {
    m.status = 'won';
    return;
  }
  m.watch++;
  m.watchTurn = 0;
  m.banished = 0;
  m.delayed = [];
}

function clearFull(ctx: ModelContext, m: Model, trap: boolean, touched?: { from: number; to: number; cols: number }): void {
  const masks = occupied(m);
  let rowSet = 0;
  let colSet = ctx.full;
  for (let row = 0; row < ctx.rows; row++) {
    colSet &= masks[row];
    if (masks[row] === ctx.full && (!touched || (row >= touched.from && row <= touched.to))) rowSet |= 1 << row;
  }
  if (touched) colSet &= touched.cols;
  if (rowSet !== 0 || colSet !== 0) clear(ctx, m, rowSet, colSet, trap);
}

function clear(ctx: ModelContext, m: Model, rowSet: number, colSet: number, trap: boolean): void {
  let lines = 0;
  for (let bits = rowSet; bits !== 0; bits &= bits - 1) lines++;
  for (let bits = colSet; bits !== 0; bits &= bits - 1) lines++;
  m.lines += lines;
  for (let row = 0; row < ctx.rows; row++) m.blocks[row] = rowSet & (1 << row) ? 0 : m.blocks[row] & ~colSet;
  const hit = banishWhere(m, (s) => (rowSet & (1 << s.row)) !== 0 || (colSet & (1 << s.col)) !== 0);
  if (trap) m.trapped += hit;

  if (ctx.charms.length > 0) fireCharms(ctx, m, rowSet, colSet, lines);
}

function fireCharms(ctx: ModelContext, m: Model, rowSet: number, colSet: number, lines: number): void {
  const { charms, combos } = ctx;
  let fired = 0;
  charms.forEach(({ line }, i) => {
    if (!line || ((line.axis === 'row' ? rowSet : colSet) & (1 << line.index)) !== 0) fired |= 1 << i;
  });
  if (fired === 0) return;
  if (combos.link) for (let last = 0; last !== fired; ) {
    last = fired;
    ctx.neighbours.forEach((near, i) => {
      if (near & fired) fired |= 1 << i;
    });
  }
  const company = (fired & (fired - 1)) !== 0;
  const goesOff = (i: number) => (fired & (1 << i)) !== 0 && (charms[i].id !== 'ward' || lines >= 2 || (combos.wardSweep && company));
  const going = charms.map((_, i) => i).filter(goesOff);
  if (combos.wardSweep) going.sort((a, b) => Number(charms[a].id === 'ward') - Number(charms[b].id === 'ward'));

  for (const i of going) {
    const { id, line } = charms[i];
    const rows = line ? (line.axis === 'row' ? 1 << line.index : 0) : rowSet;
    const cols = line ? (line.axis === 'col' ? 1 << line.index : 0) : colSet;
    const near = (s: ModelSpirit) =>
      (((rows << 1) | (rows >> 1)) & (1 << s.row)) !== 0 || (((cols << 1) | (cols >> 1)) & (1 << s.col)) !== 0;
    m.fires[id]++;
    if (id === 'love') {
      for (const s of m.spirits) if (near(s)) s.frozen = 2;
    } else if (id === 'wealth') {
      m.coins += 2;
      if (combos.wealthGauge && company && ctx.gaugeMax > 0) m.gauge = Math.min(ctx.gaugeMax, m.gauge + 3);
    } else if (id === 'study') m.peek = true;
    else if (id === 'health') m.shield = Math.min(ctx.shieldMax, m.shield + 1);
    else banishWhere(m, (s) => near(s) || (combos.wardSweep && company && s.frozen > 0));
  }
}

function banishWhere(m: Model, test: (s: ModelSpirit) => boolean): number {
  const kept = m.spirits.filter((s) => !test(s));
  const count = m.spirits.length - kept.length;
  m.spirits = kept;
  m.banished += count;
  m.total += count;
  return count;
}

function breakBlock(ctx: ModelContext, m: Model, row: number, col: number): void {
  m.blocks[row] &= ~(1 << col);
  if (ctx.gaugeMax > 0) m.gauge = Math.min(ctx.gaugeMax, m.gauge + 1);
}

function moveSpirits(ctx: ModelContext, m: Model): boolean {
  let escaped = false;
  const order = m.spirits.slice().sort((a, b) => b.row - a.row || a.col - b.col);
  const taken = (row: number, col: number) => m.spirits.some((s) => s.row === row && s.col === col);
  for (const s of order) {
    if (s.frozen > 0) {
      s.frozen--;
      continue;
    }
    if (--s.timer > 0) continue;
    s.timer = s.period;
    const below = s.row + 1;
    const bit = 1 << s.col;
    if (below >= ctx.rows) {
      if (m.shield > 0) {
        m.shield--;
        banishWhere(m, (other) => other === s);
      } else escaped = true;
    } else if (taken(below, s.col)) s.timer = 1;
    else if ((m.blocks[below] & bit) === 0) s.row = below;
    else if (ctx.vsBlock === 'break') {
      breakBlock(ctx, m, below, s.col);
      s.row = below;
    } else {
      const free = (row: number, col: number) =>
        col >= 0 && col < ctx.cols && (m.blocks[row] & (1 << col)) === 0 && !taken(row, col);
      const side =
        ctx.vsBlock === 'sidestep' ? [s.col - 1, s.col + 1].find((c) => free(s.row, c) && free(below, c)) : undefined;
      if (side === undefined) s.timer = 1;
      else s.col = side;
    }
  }
  return escaped;
}

function spawn(ctx: ModelContext, m: Model): void {
  const watch = ctx.watches[m.watch];
  const due = [...m.delayed, ...watch.spawns[m.watchTurn % watch.period]];
  m.delayed = [];
  for (const entry of due) {
    if (m.spirits.some((s) => s.row === 0 && s.col === entry.col)) {
      m.delayed.push(entry);
      continue;
    }
    if (m.blocks[0] & (1 << entry.col)) breakBlock(ctx, m, 0, entry.col);
    m.spirits.push({ row: 0, col: entry.col, timer: entry.period, frozen: 0, period: entry.period });
  }
}

