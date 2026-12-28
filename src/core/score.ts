import { CHARM_BY_ID, SPIRITS } from '../content';
import { reach } from './grid';
import {
  HEALTH, ORB_POINTS, type Box, type Breakdown, type CharmDef, type CharmState, type Fire, type GameState, type Group, type Kind, type Miss,
} from './types';

export type Scored = Pick<GameState, 'box' | 'coins' | 'steps' | 'prevKind'> & { /** Steps already taken. */ taken: number };

export const hasBridge = (box: Box): boolean => box.some((c) => c && CHARM_BY_ID[c.id]!.op === 'bridge');

/** The number on a slip: level and growth are already in it, so this is what applies. */
export const amountOf = (charm: CharmState): number => {
  const def = CHARM_BY_ID[charm.id]!;
  return def.base + def.up * (charm.level - 1) + charm.value;
};

/** The one scoring function: both modes, the preview and the real move all come through here. */
export function score(state: Scored, group: Group): Breakdown {
  const { box, steps, taken, prevKind } = state;
  const { kind, count, health } = group;
  const defs = box.map((c) => (c ? CHARM_BY_ID[c.id]! : null));
  const fires: Fire[] = [];
  const misses: (Miss | null)[] = box.map(() => null);
  const basePoints = count * ORB_POINTS;
  let points = basePoints;
  let mult = 1;
  let coins = state.coins;

  const out = (k: Kind): number => (k === HEALTH ? health : k === kind ? count - health : 0);
  const filled = (cells: number[]): number => cells.filter((c) => box[c]).length;

  /** How many times the trigger counts right now, or why it does not. */
  const read = ({ trigger }: CharmDef, slot: number): number | Miss => {
    const cells = reach(trigger, slot);
    switch (trigger.on) {
      case 'orbs':
        return out(trigger.kind) || { why: 'luck', kind: trigger.kind };
      case 'luck':
        return out(trigger.kind) ? 1 : { why: 'luck', kind: trigger.kind };
      case 'every':
        return count;
      case 'count':
        return count >= trigger.min ? 1 : { why: 'count', need: trigger.min, have: count };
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
      case 'bridge':
        return kind !== HEALTH && health ? health : { why: 'bridge' };
      case 'right':
      case 'below':
        return filled(cells) ? 1 : { why: trigger.on };
      case 'above':
        return !filled(cells) ? { why: 'above' } : fires.some((f) => f.slot === cells[0]) ? 1 : { why: 'quiet' };
      case 'touch':
        return filled(cells) || { why: 'touch' };
      case 'gaps':
        return cells.length - filled(cells) || { why: 'gaps' };
      case 'line':
        return filled(cells) === cells.length ? 1 : { why: 'line', have: filled(cells) + 1 };
    }
  };

  // A charm that is making another one fire cannot be fired itself, so two of them never loop.
  const busy = new Set<number>();
  const fire = (slot: number, via: number | null): boolean => {
    const def = defs[slot];
    if (!def || busy.has(slot) || (via !== null && def.op === 'bridge')) return false;
    const units = read(def, slot);
    if (typeof units !== 'number') {
      if (via === null) misses[slot] = units;
      return false;
    }
    const amount = amountOf(box[slot]!);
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
      fire(reach(def.trigger, slot)[0]!, slot);
      busy.delete(slot);
      if (fires.length === at) {
        fires.pop();
        if (via === null) misses[slot] = { why: 'quiet' };
        return false;
      }
    }
    return true;
  };
  for (let slot = 0; slot < box.length; slot++) fire(slot, null);

  // Growth comes once, after the move, so the number on a slip holds for the whole move.
  const values = box.map((c, slot) => (c?.value ?? 0) + (fires.some((f) => f.slot === slot) ? (defs[slot]!.grow ?? 0) : 0));
  return { kind, count, health, basePoints, fires, misses, points, mult, total: points * mult, coins, values };
}

export const stepsTaken = (state: GameState): number => SPIRITS[state.spirit]!.steps - state.steps;

/** What goes out when the player sends one luck from the hand, or null when there is none of it. */
export function groupOf(state: GameState, kind: Kind): Group | null {
  const own = state.hand.filter((k) => k === kind).length;
  const more = kind !== HEALTH && hasBridge(state.box) ? state.hand.filter((k) => k === HEALTH).length : 0;
  return own ? { kind, count: own + more, health: kind === HEALTH ? own : more } : null;
}

export const scoreGroup = (state: GameState, group: Group): Breakdown => score({ ...state, taken: stepsTaken(state) }, group);

/** Everything sending out one luck would do to the numbers. */
export function scorePlay(state: GameState, kind: Kind): Breakdown | null {
  const group = groupOf(state, kind);
  return group && scoreGroup(state, group);
}
