import { CHARM_BY_ID, SPIRITS } from '../content';
import { HEALTH, isPath, pathKind } from './board';
import {
  ORB_POINTS, type Breakdown, type CharmDef, type CharmState, type Fire, type GameState, type Kind, type Miss,
} from './types';

export type Scored = Pick<GameState, 'charms' | 'coins' | 'steps' | 'prevKind'> & { /** Steps already taken. */ taken: number };

export const hasBridge = (charms: readonly CharmState[]): boolean => charms.some((c) => CHARM_BY_ID[c.id]!.op === 'bridge');

/** The number on a slip: level and growth are already in it, so this is what applies. */
export const amountOf = (charm: CharmState): number => {
  const def = CHARM_BY_ID[charm.id]!;
  return def.base + def.up * (charm.level - 1) + charm.value;
};

/** Scores a path by what matters about it: its luck, its length and how many health orbs it holds. */
export function scoreChain(state: Scored, kind: Kind, count: number, health = kind === HEALTH ? count : 0): Breakdown {
  const { charms, steps, taken, prevKind } = state;
  const defs = charms.map((c) => CHARM_BY_ID[c.id]!);
  const amounts = charms.map(amountOf);
  const fires: Fire[] = [];
  const misses: (Miss | null)[] = charms.map(() => null);
  const basePoints = count * ORB_POINTS;
  let points = basePoints;
  let mult = 1;
  let coins = state.coins;

  /** How many times the trigger counts right now, or why it does not. */
  const read = ({ trigger }: CharmDef, slot: number): number | Miss => {
    switch (trigger.on) {
      case 'orbs':
        return trigger.kind === kind ? (kind === HEALTH ? health : count) : { why: 'luck', kind: trigger.kind };
      case 'luck':
        return trigger.kind === kind ? 1 : { why: 'luck', kind: trigger.kind };
      case 'every':
        return count;
      case 'length':
        return count >= trigger.min ? 1 : { why: 'length', need: trigger.min, have: count };
      case 'same':
        return kind === prevKind ? 1 : { why: 'same', prev: prevKind };
      case 'coins':
        return coins || { why: 'coins', need: 1, have: 0 };
      case 'rich':
        return coins >= trigger.min ? 1 : { why: 'coins', need: trigger.min, have: coins };
      case 'last':
        return steps === 1 ? 1 : { why: 'last' };
      case 'steps':
        return taken || { why: 'steps' };
      case 'left':
        return slot || { why: 'left' };
      case 'right':
        return defs[slot + 1] ? 1 : { why: 'right' };
      case 'first':
        return slot ? 1 : { why: 'self' };
      case 'bridge':
        return kind !== HEALTH && health ? health : { why: 'bridge' };
    }
  };

  // A charm that is making another one fire cannot be fired itself, so two of them never loop.
  const busy = new Set<number>();
  const fire = (slot: number, via: number | null): boolean => {
    const def = defs[slot]!;
    if (busy.has(slot) || (via !== null && def.op === 'bridge')) return false;
    const units = read(def, slot);
    if (typeof units !== 'number') {
      if (via === null) misses[slot] = units;
      return false;
    }
    const amount = amounts[slot]!;
    const before = { points, mult, coins };
    const sums = def.op === 'points' || def.op === 'mult' || def.op === 'coins';
    const value = def.op === 'bridge' ? units : sums ? units * amount : amount;
    if (def.op === 'points') points += value;
    else if (def.op === 'mult') mult += value;
    else if (def.op === 'times') mult *= value;
    else if (def.op === 'coins') coins += value;
    fires.push({ slot, via, op: def.op, amount, units, value, before, points, mult, coins });
    if (def.op === 'again') {
      const at = fires.length;
      busy.add(slot);
      fire(def.trigger.on === 'first' ? 0 : slot + 1, slot);
      busy.delete(slot);
      if (fires.length === at) {
        fires.pop();
        if (via === null) misses[slot] = { why: 'quiet' };
        return false;
      }
    }
    return true;
  };
  for (let slot = 0; slot < charms.length; slot++) fire(slot, null);

  // Growth comes once, after the move, so the number on a slip holds for the whole move.
  const values = charms.map((c, slot) => c.value + (fires.some((f) => f.slot === slot) ? (defs[slot]!.grow ?? 0) : 0));
  return { kind, count, health, basePoints, fires, misses, points, mult, total: points * mult, coins, values };
}

export const stepsTaken = (state: GameState): number => SPIRITS[state.spirit]!.steps - state.steps;

/** What a path would do, even while it is still too short to count. */
export function scorePath(state: GameState, path: readonly number[]): Breakdown {
  const health = path.filter((c) => state.board[c] === HEALTH).length;
  return scoreChain({ ...state, taken: stepsTaken(state) }, pathKind(state.board, path, hasBridge(state.charms)), path.length, health);
}

/** Everything a move would do to the numbers, or null when the path is not a legal move. */
export function scoreMove(state: GameState, path: readonly number[]): Breakdown | null {
  return isPath(state.board, path, hasBridge(state.charms)) ? scorePath(state, path) : null;
}
