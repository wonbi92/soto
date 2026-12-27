import { countFits, occupied } from './model';
import type { Model, ModelContext, Shape } from './model';

/** How much a bot cares about each feature of a position. Higher totals are better positions. */
export interface Weights {
  /** Per spirit banished so far. */
  banish: number;
  /** Worst-case cost of one spirit about to reach the gate; falls with the square of its remaining turns. */
  danger: number;
  /** Turns from the gate at which a spirit starts to matter. */
  horizon: number;
  /** Share (0–1) of the danger removed when a line in the spirit's path only lacks the spirit itself. */
  setup: number;
  /** Per block on the board. */
  block: number;
  /** Per border between a filled and an empty cell. */
  edge: number;
  /** Per empty cell shut in on all four sides. */
  hole: number;
  /** For a line that is full but for one cell; falls with the square of what is missing. */
  progress: number;
  /** Chance-weighted cost of a piece that fits nowhere. */
  noFit: number;
  /** Chance-weighted cost of a piece with few places (divided by the number of places). */
  fewFits: number;
  /** Per filled part of the gauge, and extra when it is full. */
  gauge: number;
  gaugeFull: number;
  shield: number;
  /** Per charm fire (halved for wealth and study, which do not defend by themselves). */
  fire: number;
  /** For a charm line that is nearly full, on top of `progress`; counted once per charm the line sets off. */
  charmProgress: number;
  /** Per frozen spirit while a ward that can banish it is owned. */
  frozen: number;
}

export interface PoolShape {
  shape: Shape;
  chance: number;
}

const bitCount = (mask: number) => {
  let count = 0;
  for (let bits = mask; bits !== 0; bits &= bits - 1) count++;
  return count;
};
const POP = Uint8Array.from({ length: 4096 }, (_, i) => bitCount(i));
const pop = (mask: number) => (mask < 4096 ? POP[mask] : bitCount(mask));

/** Scores a position by looking at the board only. Coming pieces are unknown, so only the pool's odds are used. */
export function evaluate(ctx: ModelContext, m: Model, pool: PoolShape[], w: Weights): number {
  if (m.status === 'won') return 1e7;
  if (m.status === 'gate') return -1e6;
  const { rows, cols, full } = ctx;
  const masks = occupied(m);
  let score = w.banish * m.total;

  // Board shape
  let blocks = 0;
  let edges = 0;
  let holes = 0;
  const colFill = new Array<number>(cols).fill(0);
  const fillValue = (missing: number, size: number) => ((size - missing) / size) ** 2 / Math.max(1, missing);
  let progress = 0;
  const wide = full | (1 << cols);
  for (let row = 0; row < rows; row++) {
    const mask = masks[row];
    const up = row > 0 ? masks[row - 1] : full;
    const down = row < rows - 1 ? masks[row + 1] : full;
    blocks += pop(m.blocks[row]);
    const walled = (mask << 1) | 1 | (1 << (cols + 1));
    edges += pop((walled ^ (walled >> 1)) & wide) + pop(mask ^ up);
    holes += pop(~mask & full & up & down & (walled & full) & ((walled >> 2) & full));
    progress += fillValue(cols - pop(mask), cols);
    for (let col = 0; col < cols; col++) colFill[col] += (mask >> col) & 1;
  }
  for (const count of colFill) progress += fillValue(rows - count, rows);
  score += w.progress * progress - w.block * blocks - w.edge * edges - w.hole * holes;

  // Spirits, nearest to the gate first, each using up the line set for it
  let usedRows = 0;
  const order = m.spirits.length > 1 ? m.spirits.slice().sort((a, b) => b.row - a.row) : m.spirits;
  for (const s of order) {
    const turns = (rows - 1 - s.row) * s.period + s.timer + s.frozen;
    const bit = 1 << s.col;
    let cover = 1 - Math.min(rows - colFill[s.col], cols) / cols;
    let coverRow = -1;
    for (let row = s.row; row < rows; row++) {
      if (usedRows & (1 << row)) continue;
      const missing = cols - pop(masks[row] | bit);
      const time = (row - s.row) * s.period + s.timer + s.frozen;
      // Placing about three cells a turn, a line further from done than that cannot be ready in time.
      let ready = missing === 0 ? 1 : missing > 3 * time ? 0 : (1 - missing / cols) ** 2 * 0.9;
      // With the trap off the spirit's own move never completes the line, so a set trap is worth less.
      if (missing === 0 && row !== s.row && !ctx.trap) ready = 0.7;
      if (ready > cover) {
        cover = ready;
        coverRow = row;
      }
    }
    if (coverRow >= 0) usedRows |= 1 << coverRow;
    const near = Math.max(0, 1 - (turns - 1) / w.horizon);
    score -= w.danger * near * near * (1 - w.setup * cover);
  }

  // Room for coming pieces
  for (const { shape, chance } of pool) {
    const places = countFits(ctx, masks, shape);
    score -= chance * (places === 0 ? w.noFit : w.fewFits / places);
  }

  if (ctx.gaugeMax > 0) score += w.gauge * m.gauge + (m.gauge >= ctx.gaugeMax ? w.gaugeFull : 0);
  score += w.shield * m.shield;
  const { love, wealth, study, health, ward } = m.fires;
  score += w.fire * (love + health + ward + (wealth + study) / 2);
  if (ctx.combos.wardSweep && ctx.charms.some(({ id }) => id === 'ward')) {
    for (const s of m.spirits) if (s.frozen > 0) score += w.frozen;
  }
  for (let i = 0; i < ctx.charms.length; i++) {
    const { line } = ctx.charms[i];
    if (!line) continue;
    let group = 1 << i;
    if (ctx.combos.link) for (let last = 0; last !== group; ) {
      last = group;
      for (let j = 0; j < ctx.neighbours.length; j++) if (ctx.neighbours[j] & group) group |= 1 << j;
    }
    const count = line.axis === 'row' ? pop(masks[line.index]) : colFill[line.index];
    const size = line.axis === 'row' ? cols : rows;
    score += w.charmProgress * pop(group) * fillValue(size - count, size);
  }
  return score;
}
