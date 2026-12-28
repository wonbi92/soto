import { CHARM_BY_ID } from '../content';
import { reach, type Box, type Breakdown, type Fire } from '../core';
import { S } from './strings';

/** The cell a repeating charm points at. */
export const targetOf = (slot: number, box: Box): number => reach(CHARM_BY_ID[box[slot]!.id]!.trigger, slot)[0]!;

/** Says in one line where a firing got its number from. */
export function because(f: Fire, b: Breakdown, box: Box): string {
  const name = (slot: number): string => CHARM_BY_ID[box[slot]!.id]!.name;
  const { trigger } = CHARM_BY_ID[box[f.slot]!.id]!;
  const to = S.effect(f.op, f.value);
  const line = ((): string => {
    switch (trigger.on) {
      case 'orbs': return S.why.orbs(trigger.kind, f.units, f.amount, to);
      case 'luck': return S.why.luck(trigger.kind, to);
      case 'every': return S.why.every(f.units, f.amount, to);
      case 'count': return S.why.count(b.count, trigger.min, to);
      case 'same': return S.why.same(b.kind, to);
      case 'coins': return S.why.coins(f.units, f.amount, to);
      case 'rich': return S.why.rich(f.before.coins, trigger.min, to);
      case 'last': return S.why.last(to);
      case 'steps': return S.why.steps(f.units, f.amount, to);
      case 'bridge': return S.why.bridge(f.units);
      case 'right': return S.why.right(name(targetOf(f.slot, box)));
      case 'below': return S.why.below(name(targetOf(f.slot, box)));
      case 'above': return S.why.above(name(targetOf(f.slot, box)), to);
      case 'touch': return S.why.touch(f.units, f.amount, to);
      case 'gaps': return S.why.gaps(f.units, f.amount, to);
      case 'line': return S.why.line(to);
    }
  })();
  return f.via === null ? line : S.why.via(name(f.via), line);
}

/** One worked example for a charm whose number is `amount`. */
export function example(id: string, amount: number, coins: number): string {
  const { trigger, op } = CHARM_BY_ID[id]!;
  const by = (units: number): string => S.effect(op, units * amount);
  switch (trigger.on) {
    case 'orbs': return S.example.orbs(trigger.kind, 3, by(3));
    case 'every': return S.example.every(3, by(3));
    case 'coins': return S.example.coins(coins || 10, by(coins || 10));
    case 'steps': return S.example.steps(3, by(3));
    case 'touch': return S.example.touch(3, by(3));
    case 'gaps': return S.example.gaps(3, by(3));
    case 'right':
    case 'below': return S.example.again;
    case 'bridge': return S.example.bridge;
    default: return op === 'times' ? S.example.times(amount) : S.example.sum(amount);
  }
}
