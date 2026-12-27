import { CHARM_BY_ID, SPIRITS } from '../content';
import { HEALTH, isPath, pathKind } from './board';
import { ORB_POINTS, type Breakdown, type CharmState, type Fire, type FireContext, type GameState, type Kind } from './types';

type Scored = Pick<GameState, 'charms' | 'coins' | 'spent' | 'steps' | 'prevKind'> & { /** Steps already taken. */ taken: number };

export const hasBridge = (charms: readonly CharmState[]): boolean => charms.some((c) => CHARM_BY_ID[c.id]!.bridges);

/** Whether the charms in slots `slot` and `slot + 1` are of one luck, and so tied together. */
export const tied = (charms: readonly CharmState[], slot: number): boolean =>
  slot >= 0 && slot + 1 < charms.length && CHARM_BY_ID[charms[slot]!.id]!.kind === CHARM_BY_ID[charms[slot + 1]!.id]!.kind;

/** Working levels: a charm's own level, plus one for each neighbour of the same luck. */
export const levelsOf = (charms: readonly CharmState[]): number[] =>
  charms.map((c, slot) => c.level + Number(tied(charms, slot - 1)) + Number(tied(charms, slot)));

/** Scores a path by what matters about it: its luck, its length and how many health orbs it holds. */
export function scoreChain(state: Scored, kind: Kind, count: number, health = kind === HEALTH ? count : 0): Breakdown {
  const { charms, steps, taken, prevKind, spent } = state;
  const defs = charms.map((c) => CHARM_BY_ID[c.id]!);
  const charmKinds = defs.map((d) => d.kind);
  const levels = levelsOf(charms);
  const values = charms.map((c) => c.value);
  const fires: Fire[] = [];
  const basePoints = count * ORB_POINTS;
  let points = basePoints;
  let mult = 1;
  let coins = state.coins;
  let dye = 0;

  const fire = (slot: number, via: number | null): void => {
    const def = defs[slot];
    if (!def) return;
    const { effect } = def;
    const level = levels[slot]!;
    const record = (op: Fire['op'], value: number): void => {
      fires.push({ slot, via, op, value, points, mult, coins, grown: values[slot]! });
    };
    if (effect.op === 'again') {
      const target = effect.target(slot);
      // One that repeats never repeats another one, so nothing can loop.
      if (via !== null) return;
      const more = effect.mult(level);
      mult += more;
      record('again', more);
      if (defs[target] && defs[target]!.effect.op !== 'again') fire(target, slot);
      return;
    }
    const context: FireContext = {
      kind, count, health, prevKind, steps, taken, coins, spent, charmKinds, level, value: values[slot]!, fired: fires.length,
    };
    if (def.grow) context.value = values[slot]! += def.grow(context);
    const value = effect.value(context);
    if (value === (effect.op === 'times' ? 1 : 0)) return;
    if (effect.op === 'points') points += value;
    else if (effect.op === 'mult') mult += value;
    else if (effect.op === 'times') mult *= value;
    else if (effect.op === 'coins') coins += value;
    else dye += value;
    record(effect.op, value);
  };
  for (let slot = 0; slot < charms.length; slot++) fire(slot, null);

  return { kind, count, basePoints, fires, points, mult, total: points * mult, coins, dye, values };
}

/** Everything a move would do to the numbers, or null when the path is not a legal move. */
export function scoreMove(state: GameState, path: readonly number[]): Breakdown | null {
  const bridges = hasBridge(state.charms);
  if (!isPath(state.board, path, bridges)) return null;
  const health = path.filter((c) => state.board[c] === HEALTH).length;
  return scoreChain({ ...state, taken: stepsTaken(state) }, pathKind(state.board, path, bridges), path.length, health);
}

export const stepsTaken = (state: GameState): number => SPIRITS[state.spirit]!.steps - state.steps;
