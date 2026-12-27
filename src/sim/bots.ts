import {
  REROLL_COST,
  hasCombo,
  legalActionTypes,
  lineCells,
  openCharmLines,
  isEmpty,
  peekNextHand,
  validPlacements,
} from '../core';
import type { Action, CharmId, ComboId, GameState, Line } from '../core';
import { evaluate } from './evaluate';
import type { PoolShape, Weights } from './evaluate';
import { contextOf, countFits, fits, modelOf, occupied, placeShape, shapeOf, spendGauge } from './model';
import type { Model, ModelContext, Shape } from './model';
import type { Random } from './random';

/** Chooses a legal action for a game that is `playing` or `picking`. */
export type Bot = (state: GameState) => Action;

/** Weights of the strong bot, found by a random search over nights about as hard as night-5. */
export const STRONG_WEIGHTS: Weights = {
  banish: 12,
  danger: 180,
  horizon: 10,
  setup: 0.97,
  block: 0.8,
  edge: 0.95,
  hole: 7.8,
  progress: 30,
  noFit: 170,
  fewFits: 16,
  gauge: 2.5,
  gaugeFull: 17.5,
  shield: 200,
  fire: 25,
  charmProgress: 25,
  frozen: 10,
};

/** The casual bot sees kills, near danger and a tidy board, but plans no setups, charms or room for later pieces. */
const CASUAL_WEIGHTS: Weights = {
  ...STRONG_WEIGHTS,
  horizon: 8,
  setup: 0,
  noFit: 0,
  fewFits: 0,
  gauge: 0,
  gaugeFull: 0,
  shield: 0,
  fire: 0,
  charmProgress: 0,
  frozen: 0,
};

/** Uniformly random over every legal action, except that `undo` is never used. */
export function randomBot(random: Random): Bot {
  return (state) => {
    if (state.status === 'picking') {
      const lines = state.rules.charmMode === 'line' ? openCharmLines(state) : [undefined];
      const picks = state.offers.flatMap((_, offer) => lines.map((line): Action => ({ type: 'pickCharm', offer, line })));
      const options: Action[] = state.coins >= REROLL_COST ? [...picks, { type: 'reroll' }] : picks;
      return options[random(options.length)];
    }
    const options = placements(state);
    if (legalActionTypes(state).includes('useGauge')) {
      for (const line of boardLines(state)) options.push({ type: 'useGauge', ...line });
    }
    return options[random(options.length)];
  };
}

/** Greedy: the best single placement, with the gauge kept for emergencies and charms picked at random. */
export function casualBot(random: Random): Bot {
  const pickAnything = randomBot(random);
  return (state) => (state.status === 'picking' ? pickAnything(state) : search(state, CASUAL_WEIGHTS, 1, 1));
}

/** Plans the whole hand (and the next one while a study charm shows it) with a beam search, replanning every turn. */
export function strongBot(weights: Weights = STRONG_WEIGHTS, width = 8, plan: CharmId[] = []): Bot {
  return (state) => (state.status === 'picking' ? pickCharm(state, plan) : search(state, weights, width, 4));
}

/** Places blocks exactly like the strong bot but ignores charms: random picks on random lines, and its search does not know them. */
export function blindBot(random: Random): Bot {
  const pickAnything = randomBot(random);
  return (state) => {
    if (state.status === 'picking') return pickAnything(state);
    // Hiding the charms from the search changes nothing else: shield, freezes and gauge already gained stay visible.
    return search({ ...state, charms: [] }, STRONG_WEIGHTS, 8, 4);
  };
}

/** Plays toward charm lines like the strong bot, but picks charms and lines at random: shows what the build choice alone is worth. */
export function scatterBot(random: Random): Bot {
  const pickAnything = randomBot(random);
  const strong = strongBot();
  return (state) => (state.status === 'picking' ? pickAnything(state) : strong(state));
}

function placements(state: GameState): Action[] {
  return validPlacements(state).flatMap((cells, slot) =>
    cells.map((cell): Action => ({ type: 'place', slot: slot as 0 | 1 | 2, ...cell })),
  );
}

/** Lines with something on them. */
function boardLines(state: GameState): Line[] {
  const lines = [
    ...state.blocks.map((_, index): Line => ({ axis: 'row', index })),
    ...state.blocks[0].map((_, index): Line => ({ axis: 'col', index })),
  ];
  return lines.filter((line) => lineCells(state, line).some((c) => !isEmpty(state, c.row, c.col)));
}

// ---- Search ----

interface Node {
  model: Model;
  /** Pieces of the current hand not placed yet, by slot. */
  hand: (string | null)[];
  /** The next hand, if it is visible. */
  next: string[] | null;
  score: number;
  first: Action | null;
}

const STUCK = -5e5;

function search(state: GameState, weights: Weights, width: number, maxDepth: number): Action {
  const ctx = contextOf(state);
  const shapes: Record<string, Shape> = {};
  const shape = (id: string) => (shapes[id] ??= shapeOf(state.defs.pieces[id].cells));
  const pool = poolOf(state, shape);
  const score = (m: Model) => evaluate(ctx, m, pool, weights);

  const root = modelOf(state);
  let beam: Node[] = [{ model: root, hand: state.hand, next: peekNextHand(state), score: 0, first: null }];
  let best: Node | null = null;
  for (let depth = 0; depth < maxDepth && beam.length > 0; depth++) {
    const found: Node[] = [];
    for (const parent of beam) {
      const from = [parent, ...gaugeVariants(ctx, parent, score, width === 1 ? 1 : 3)];
      from.forEach((node, variant) => {
        const masks = occupied(node.model);
        const seen = new Set<string>();
        node.hand.forEach((id, slot) => {
          if (!id || seen.has(id)) return;
          seen.add(id);
          const hand = node.hand.map((other, i) => (i === slot ? null : other));
          const empty = hand.every((other) => other === null);
          fits(ctx, masks, shape(id), (row, col) => {
            const model = placeShape(ctx, node.model, shape(id), row, col);
            const child: Node = {
              model,
              hand: empty && node.next ? node.next : hand,
              next: empty ? null : node.next,
              score: score(model),
              first: node.first ?? { type: 'place', slot: slot as 0 | 1 | 2, row, col },
            };
            if (child.score > STUCK && isStuck(ctx, child, shape)) child.score += STUCK;
            // Prefer keeping the gauge when it makes no difference.
            if (variant > 0) child.score -= 0.01;
            found.push(child);
          });
        });
      });
    }
    if (found.length === 0) break;
    found.sort((a, b) => b.score - a.score);
    best = found[0];
    if (best.model.status === 'won') break;
    // With no pieces left to plan, the best end position wins.
    beam = distinct(found, width).filter((node) => node.model.status === 'open' && node.hand.some((id) => id !== null));
    if (width === 1) break;
  }
  if (best?.first) return best.first;

  // Nothing fits at all: only the gauge is left.
  const [variant] = gaugeVariants(ctx, beam[0], score, 1);
  return variant.first!;
}

/** The best few ways to spend a full gauge now. They cost no turn. */
function gaugeVariants(ctx: ModelContext, node: Node, score: (m: Model) => number, keep: number): Node[] {
  if (ctx.gaugeMax === 0 || node.model.gauge < ctx.gaugeMax) return [];
  const lines = [
    ...Array.from({ length: ctx.rows }, (_, index): Line => ({ axis: 'row', index })),
    ...Array.from({ length: ctx.cols }, (_, index): Line => ({ axis: 'col', index })),
  ];
  const variants: Node[] = [];
  for (const line of lines) {
    const model = spendGauge(ctx, node.model, line);
    if (model) variants.push({ ...node, model, score: score(model), first: node.first ?? { type: 'useGauge', ...line } });
  }
  return variants.sort((a, b) => b.score - a.score).slice(0, keep);
}

function isStuck(ctx: ModelContext, node: Node, shape: (id: string) => Shape): boolean {
  if (ctx.gaugeMax > 0 && node.model.gauge >= ctx.gaugeMax) return false;
  const left = node.hand.filter((id) => id !== null);
  if (left.length === 0) return false;
  const masks = occupied(node.model);
  return left.every((id) => countFits(ctx, masks, shape(id)) === 0);
}

/** The first `count` nodes with different positions. Different orders often end in the same one. */
function distinct(sorted: Node[], count: number): Node[] {
  const seen = new Set<string>();
  const kept: Node[] = [];
  for (const node of sorted) {
    if (kept.length >= count) break;
    const key = `${node.score}|${node.model.blocks.join()}|${node.hand.join()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(node);
  }
  return kept;
}

function poolOf(state: GameState, shape: (id: string) => Shape): PoolShape[] {
  const ids = state.night.pieces;
  return [...new Set(ids)].map((id) => ({ shape: shape(id), chance: ids.filter((other) => other === id).length / ids.length }));
}

// ---- Charms ----

/** Worth of a charm by itself, and of two charms that can fire together. Set from the measured win rates of every build. */
const SOLO: Record<CharmId, number> = { health: 5, love: 2.5, ward: 2, study: 1.5, wealth: 2 };
const PAIRS: [CharmId, CharmId, ComboId, number][] = [
  ['health', 'ward', 'wardSweep', 5],
  ['love', 'ward', 'wardSweep', 2],
  ['wealth', 'ward', 'wardSweep', 3],
  ['wealth', 'health', 'wealthGauge', 3],
  ['wealth', 'wealth', 'wealthGauge', 3],
  ['wealth', 'love', 'wealthGauge', 2],
];

function pickCharm(state: GameState, plan: CharmId[]): Action {
  const owned = state.charms.map((c) => c.id);
  const missing = [...plan];
  for (const id of owned) if (missing.includes(id)) missing.splice(missing.indexOf(id), 1);
  const worth = (id: CharmId) => {
    if (missing.includes(id)) return 100;
    const pairs = PAIRS.filter(
      ([a, b, combo]) =>
        hasCombo(state, 'link') && hasCombo(state, combo) && ((a === id && owned.includes(b)) || (b === id && owned.includes(a))),
    );
    return SOLO[id] / (owned.includes(id) ? 4 : 1) + pairs.reduce((sum, pair) => sum + pair[3], 0);
  };
  const best = state.offers.reduce((a, id, i) => (worth(id) > worth(state.offers[a]) ? i : a), 0);
  if (state.coins >= REROLL_COST && worth(state.offers[best]) < 4) return { type: 'reroll' };
  if (state.rules.charmMode !== 'line') return { type: 'pickCharm', offer: best };
  return { type: 'pickCharm', offer: best, line: bestLine(state) };
}

/**
 * The line most likely to clear often. Rows are shorter than columns, and in measured games the rows just
 * below the top clear most, because that is where spirits are caught. A line that is already filling up is better still.
 * With the link rule, a row next to a charm the player already owns beats everything else.
 */
function bestLine(state: GameState): Line {
  const { rows, cols } = state.rules;
  const rate = (line: Line) => {
    if (line.axis === 'col') return 0;
    const filled = lineCells(state, line).filter((c) => !isEmpty(state, c.row, c.col)).length;
    const beside = state.charms.some((c) => c.line?.axis === 'row' && Math.abs(c.line.index - line.index) === 1);
    return 2 + filled / cols - (1.5 * Math.abs(line.index - 1.5)) / rows + (beside && hasCombo(state, 'link') ? 2 : 0);
  };
  return openCharmLines(state).reduce((a, b) => (rate(b) > rate(a) ? b : a));
}
