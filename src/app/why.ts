import { CHARM_BY_ID } from '../content';
import type { Breakdown, CharmState, Fire } from '../core';
import { S } from './strings';

/** The slot a repeating charm points at. */
export const targetOf = (slot: number, charms: readonly CharmState[]): number =>
  CHARM_BY_ID[charms[slot]!.id]!.trigger.on === 'first' ? 0 : slot + 1;

/** Says in one line where a firing got its number from. */
export function because(f: Fire, b: Breakdown, charms: readonly CharmState[]): string {
  const name = (slot: number): string => CHARM_BY_ID[charms[slot]!.id]!.name;
  const { trigger } = CHARM_BY_ID[charms[f.slot]!.id]!;
  const to = S.effect(f.op, f.value);
  const line = ((): string => {
    switch (trigger.on) {
      case 'orbs': return S.why.orbs(trigger.kind, f.units, f.amount, to);
      case 'luck': return S.why.luck(trigger.kind, to);
      case 'every': return S.why.every(f.units, f.amount, to);
      case 'length': return S.why.length(b.count, trigger.min, to);
      case 'same': return S.why.same(b.kind, to);
      case 'coins': return S.why.coins(f.units, f.amount, to);
      case 'rich': return S.why.rich(f.before.coins, trigger.min, to);
      case 'last': return S.why.last(to);
      case 'steps': return S.why.steps(f.units, f.amount, to);
      case 'left': return S.why.left(f.units, f.amount, to);
      case 'right': return S.why.right(name(targetOf(f.slot, charms)));
      case 'first': return S.why.first(name(0));
      case 'bridge': return S.why.bridge(f.units);
    }
  })();
  return f.via === null ? line : S.why.via(name(f.via), line);
}

/** One worked example for a charm whose number is `amount`. */
export function example(id: string, amount: number, coins: number): string {
  const { trigger, op } = CHARM_BY_ID[id]!;
  const by = (units: number): string => S.effect(op, units * amount);
  switch (trigger.on) {
    case 'orbs': return S.example.orbs(trigger.kind, 4, by(4));
    case 'every': return S.example.every(4, by(4));
    case 'coins': return S.example.coins(coins || 10, by(coins || 10));
    case 'steps': return S.example.steps(3, by(3));
    case 'left': return S.example.left(3, by(3));
    case 'right':
    case 'first': return S.example.again;
    case 'bridge': return S.example.bridge;
    default: return op === 'times' ? S.example.times(amount) : S.example.sum(amount);
  }
}
