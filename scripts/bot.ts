// Simple players, shared by the tuning script and the browser check.
import { SPIRITS } from '../src/content';
import {
  CHARM_PRICE, MAX_CHARMS, hasBridge, longestPaths, priceNow, rerollCost, scoreChain, scoreMove, step,
  type Action, type CharmState, type GameState, type Kind,
} from '../src/core';

/** The longest chain this player ever draws. */
export type Reach = number;
export const ORDINARY = 4;
export const DECENT = 7;
export const PERFECT = 36;

/** The strongest move within reach; a player with 배짱부 holds back so that the spirit falls on its last step. */
export function bestMove(state: GameState, reach: Reach = DECENT): number[] {
  const options: { path: number[]; total: number; worth: number }[] = [];
  for (const path of longestPaths(state.board, hasBridge(state.charms), 600)) {
    for (let n = 3; n <= Math.min(path.length, reach); n++) {
      const b = scoreMove(state, path.slice(0, n));
      if (b) options.push({ path: path.slice(0, n), total: b.total, worth: b.total + b.coins / 100 });
    }
  }
  options.sort((a, b) => b.worth - a.worth);
  if (state.steps > 1 && state.charms.some((c) => c.id === 'nerve') && state.spirit < SPIRITS.length - 1) {
    const last = Math.max(...options.map((o) => scoreMove({ ...state, steps: 1 }, o.path)!.total));
    const gentle = options.filter((o) => o.total < state.left);
    if (last * 0.6 > state.left && gentle.length) return gentle.at(-1)!.path;
  }
  return options[0]!.path;
}

/** How strong a row is over typical moves, counting the moves it likes most. Growing charms get some credit for later. */
function worth(charms: CharmState[], state: GameState): number {
  const later = SPIRITS.length - state.spirit;
  const row = charms.map((c) => ({
    ...c,
    value: c.value + (c.id === 'scholar' ? later * c.level : c.id === 'nerve' ? (later / 3) * c.level : 0),
  }));
  const purse = charms.find((c) => c.id === 'purse');
  const coins = state.coins + (purse ? purse.level * later : 0);
  const more = hasBridge(charms) ? 3 : 0;
  const totals: number[] = [];
  for (let kind = 0 as Kind; kind < 5; kind++) {
    for (const [count, same, steps, weight] of [[4, 1, 3, 1], [4, 0, 3, 1.5], [5, 0, 3, 0.8], [4, 0, 1, 1.2]] as const) {
      const prevKind = (same ? kind : (kind + 1) % 5) as Kind;
      const b = scoreChain({ charms: row, coins, spent: state.spent, steps, taken: 5 - steps, prevKind }, kind, count + more, more || undefined);
      totals.push(weight * b.total ** 0.4 * (1 + b.dye * 0.04));
    }
  }
  return totals.sort((a, b) => b - a).slice(0, 8).reduce((sum, t) => sum + t, 0);
}

export function arrange(charms: CharmState[], state: GameState): CharmState[] {
  let row = [...charms];
  let top = worth(row, state);
  for (let better = true; better; ) {
    better = false;
    for (let from = 0; from < row.length; from++) {
      for (let to = 0; to < row.length; to++) {
        const tried = [...row];
        tried.splice(to, 0, ...tried.splice(from, 1));
        const w = worth(tried, state);
        if (w > top * 1.0001) [row, top, better] = [tried, w, true];
      }
    }
  }
  return row;
}

export interface Strategy {
  name: string;
  /** Next action at the stall. */
  shop: (state: GameState, random: () => number) => Action;
  /** Whether the row is put in a good order before leaving. */
  orders: boolean;
}

/** Follows a list of wanted charms, best first. `keep` coins are never spent. */
const wants = (name: string, list: string[], keep = 0): Strategy => ({
  name,
  orders: true,
  shop: (state) => {
    const rank = (id: string): number => (list.includes(id) ? list.indexOf(id) : 99);
    const offer = state.stall!.offer
      .flatMap((id, index) => (id ? [{ id, index, owned: state.charms.some((c) => c.id === id) }] : []))
      .sort((a, b) => rank(a.id) - rank(b.id));
    const cost = priceNow(state);
    const full = state.charms.length >= MAX_CHARMS;
    const worst = state.charms.map((c, slot) => ({ slot, r: rank(c.id) - c.level })).sort((a, b) => b.r - a.r)[0];
    for (const o of offer) {
      if (rank(o.id) === 99 || (cost && state.coins - cost < keep)) continue;
      if (o.owned || !full) return { type: 'take', index: o.index };
      if (rank(o.id) < worst!.r) return { type: 'take', index: o.index, replace: worst!.slot };
    }
    if (state.coins - rerollCost(state) >= keep + (cost ? CHARM_PRICE : 0)) return { type: 'reroll' };
    if (!cost || full) return { type: 'leave' };
    return cost === 0 && offer[0] ? { type: 'take', index: offer[0].index } : { type: 'leave' };
  },
});

const anything: Strategy['shop'] = (state, random) => {
  const open = state.stall!.offer.flatMap((id, index) => (id ? [index] : []));
  if (!open.length || state.coins < priceNow(state)) return { type: 'leave' };
  const index = open[Math.floor(random() * open.length)]!;
  const fresh = !state.charms.some((c) => c.id === state.stall!.offer[index]);
  return { type: 'take', index, ...(fresh && state.charms.length >= MAX_CHARMS ? { replace: Math.floor(random() * MAX_CHARMS) } : {}) };
};

const reader: Strategy = {
  name: 'reads the combos',
  orders: true,
  shop: (state) => {
    const now = worth(arrange(state.charms, state), state);
    const cost = priceNow(state);
    let best: { w: number; action: Action } | null = null;
    if (state.coins >= cost) {
      state.stall!.offer.forEach((id, index) => {
        if (!id) return;
        const fresh = !state.charms.some((c) => c.id === id);
        const slots = fresh && state.charms.length >= MAX_CHARMS ? state.charms.map((_, i) => i) : [undefined];
        for (const replace of slots) {
          const action: Action = { type: 'take', index, ...(replace === undefined ? {} : { replace }) };
          const next = step(state, action).state;
          const w = worth(arrange(next.charms, next), next);
          if (!best || w > best.w) best = { w, action };
        }
      });
    }
    const found = best as { w: number; action: Action } | null;
    const gain = found ? found.w / now : 0;
    if (found && gain > (cost ? 1.12 : 1.08)) return found.action;
    if (state.coins >= rerollCost(state) + (cost ? CHARM_PRICE : 0) && state.stall!.rerolls < 4) return { type: 'reroll' };
    return found && !cost && gain > 1 ? found.action : { type: 'leave' };
  },
};

export const STRATEGIES = {
  none: { name: 'no charms', orders: false, shop: () => ({ type: 'leave' }) } as Strategy,
  random: { name: 'random, no ordering', orders: false, shop: anything } as Strategy,
  randomOrdered: { name: 'random, ordered', orders: true, shop: anything } as Strategy,
  oneKind: wants('one kind (love)', ['tie', 'kin', 'dye', 'devoted', 'echo', 'shadow']),
  coins: wants('coins', ['granary', 'purse', 'fortune', 'echo', 'spender', 'shadow'], 10),
  again: wants('retrigger + growing', ['scholar', 'echo', 'snowball', 'shadow', 'devoted', 'brink']),
  long: wants('long chains', ['bridge', 'long', 'beyond', 'echo', 'shadow', 'devoted']),
  brink: wants('brink', ['brink', 'nerve', 'patience', 'shadow', 'echo']),
  reader,
};

