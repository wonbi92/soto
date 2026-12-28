// Simple players, shared by the tuning script and the browser check.
import { CHARM_BY_ID, SPIRITS } from '../src/content';
import {
  CELLS, CHARM_PRICE, HEALTH, KINDS, hasBridge, isFull, priceNow, rerollCost, score, scoreGroup, scorePlay, step,
  type Action, type Box, type GameState, type Group, type Kind,
} from '../src/core';

const ALL = KINDS.map((_, i) => i as Kind);

/** `greedy` always sends out the strongest luck; `planner` looks a few moves ahead with the orbs it can see. */
export type Player = 'greedy' | 'planner' | 'biggest';

function options(state: GameState): { kind: Kind; total: number }[] {
  return ALL.flatMap((kind) => {
    const b = scorePlay(state, kind);
    return b ? [{ kind, total: b.total }] : [];
  }).sort((a, b) => b.total - a.total);
}

/** The best that can still happen with this spirit within `depth` moves. Orbs beyond the queue are guessed, not looked up. */
function outlook(state: GameState, depth: number, spirit: number): number {
  if (state.spirit !== spirit || state.status === 'won') return 1e12 + state.coins * 1e9;
  if (state.status === 'lost') return -1e12 - state.left;
  if (!depth) return -state.left / SPIRITS[spirit]!.luck.hand;
  let top = -Infinity;
  for (const { kind } of options(state)) top = Math.max(top, outlook(step(state, { type: 'play', kind }).state, depth - 1, spirit));
  return top;
}

export function choose(state: GameState, player: Player = 'planner'): Kind {
  const list = options(state);
  if (player === 'biggest') return [...list].sort((a, b) => state.hand.filter((k) => k === b.kind).length - state.hand.filter((k) => k === a.kind).length)[0]!.kind;
  const kills = list.filter((o) => o.total >= state.left);
  if (player === 'greedy' || kills.length || state.steps === 1) return (kills[0] ?? list[0]!).kind;
  const guess = { ...state, seed: state.seed + 1000003 };
  const depth = Math.min(state.steps, 3);
  return list.map((o) => ({ ...o, w: outlook(step(guess, { type: 'play', kind: o.kind }).state, depth - 1, state.spirit) })).sort((a, b) => b.w - a.w || b.total - a.total)[0]!.kind;
}

/** Plays the known order against the box: how far it gets, better when sooner. */
function rehearse(box: Box, state: GameState): number {
  let s: GameState = { ...state, box: box.map((c) => c && { ...c }), left: 1e15 };
  const need = state.left;
  let done = 0;
  for (let i = 0; i < state.plan.length; i++) {
    const b = scoreGroup(s, state.plan[i]!);
    done += b.total;
    if (done >= need) return 10 + state.plan.length - i;
    s = { ...s, steps: s.steps - 1, prevKind: b.kind, coins: b.coins, box: s.box.map((c, k) => c && { ...c, value: b.values[k]! }) };
  }
  return 10 * (done / need) ** 0.5;
}

/** How strong a box is over typical moves, counting the moves it likes most. Growing charms get some credit for later. */
function worth(box: Box, state: GameState): number {
  const later = SPIRITS.length - state.spirit;
  const row = box.map((c) => c && { ...c, value: c.value + (CHARM_BY_ID[c.id]!.grow ?? 0) * (later / 3) });
  const purse = box.find((c) => c?.id === 'purse');
  const coins = state.coins + (purse ? 2 * purse.level * later : 0);
  const more = hasBridge(box) ? 1 : 0;
  const totals: number[] = [];
  for (const kind of ALL) {
    for (const [count, same, steps, weight] of [[3, 1, 3, 1], [3, 0, 3, 1.5], [4, 0, 2, 1], [3, 0, 1, 1.2]] as const) {
      const prevKind = (same ? kind : (kind + 1) % 5) as Kind;
      const group: Group = { kind, count: count + more, health: kind === HEALTH ? count + more : more };
      totals.push(weight * score({ box: row, coins, steps, taken: 5 - steps, prevKind }, group).total ** 0.4);
    }
  }
  // In the hand mode the player picks the luck; in the other one everything comes up.
  const kept = state.mode === 'hand' ? 8 : 14;
  return totals.sort((a, b) => b - a).slice(0, kept).reduce((sum, t) => sum + t, 0);
}

type Judge = (box: Box, state: GameState) => number;
const climb = (start: Box, state: GameState, judge: Judge): Box => {
  let box = [...start];
  let top = judge(box, state);
  for (let better = true; better; ) {
    better = false;
    for (let from = 0; from < CELLS; from++) {
      for (let to = from + 1; to < CELLS; to++) {
        if (!box[from] && !box[to]) continue;
        const tried = [...box];
        [tried[from], tried[to]] = [tried[to]!, tried[from]!];
        const w = judge(tried, state);
        if (w > top * 1.0001) [box, top, better] = [tried, w, true];
      }
    }
  }
  return box;
};
/** Puts the box in a good order, by swapping pairs. In `watch` the known order decides, once there is one that matters. */
export function arrange(box: Box, state: GameState): Box {
  const general = climb(box, state, worth);
  return state.mode === 'watch' ? climb(general, state, rehearse) : general;
}
/** The swaps that turn the box into `want`. */
export function swaps(state: GameState, want: Box): Action[] {
  const now = state.box.map((c) => c?.id ?? null);
  const actions: Action[] = [];
  want.forEach((c, to) => {
    const id = c?.id ?? null;
    if (!id || now[to] === id) return;
    const from = now.indexOf(id);
    actions.push({ type: 'swap', from, to });
    [now[from], now[to]] = [now[to]!, now[from]!];
  });
  return actions;
}

export interface Strategy {
  name: string;
  /** Next action at the stall. */
  shop: (state: GameState, random: () => number) => Action;
  /** Whether the box is put in a good order before leaving. */
  orders: boolean;
}

/** Follows a list of wanted charms, best first. `keep` coins are never spent. */
const wants = (name: string, list: string[], keep = 0): Strategy => ({
  name,
  orders: true,
  shop: (state) => {
    const rank = (id: string): number => (list.includes(id) ? list.indexOf(id) : 99);
    const offer = state.stall!.offer
      .flatMap((id, index) => (id ? [{ id, index, owned: state.box.some((c) => c?.id === id) }] : []))
      .sort((a, b) => rank(a.id) - rank(b.id));
    const cost = priceNow(state);
    const full = isFull(state);
    const worst = state.box.flatMap((c, slot) => (c ? [{ slot, r: rank(c.id) - c.level }] : [])).sort((a, b) => b.r - a.r)[0];
    for (const o of offer) {
      if (rank(o.id) === 99 || (cost && state.coins - cost < keep)) continue;
      if (o.owned || !full) return { type: 'take', index: o.index };
      if (rank(o.id) < worst!.r) return { type: 'take', index: o.index, slot: worst!.slot };
    }
    if (state.coins - rerollCost(state) >= keep + (cost ? CHARM_PRICE : 0)) return { type: 'reroll' };
    return !cost && !full && offer[0] ? { type: 'take', index: offer[0].index } : { type: 'leave' };
  },
});

const anything: Strategy['shop'] = (state, random) => {
  const open = state.stall!.offer.flatMap((id, index) => (id ? [index] : []));
  if (!open.length || state.coins < priceNow(state)) return { type: 'leave' };
  const index = open[Math.floor(random() * open.length)]!;
  const fresh = !state.box.some((c) => c?.id === state.stall!.offer[index]);
  return { type: 'take', index, ...(fresh && isFull(state) ? { slot: Math.floor(random() * CELLS) } : {}) };
};

const reader: Strategy = {
  name: 'reads the combos',
  orders: true,
  shop: (state) => {
    const judge = (box: Box, s: GameState): number => worth(climb(box, s, worth), s) * (s.mode === 'watch' ? 1 + rehearse(climb(box, s, worth), s) / 40 : 1);
    const now = judge(state.box, state);
    const cost = priceNow(state);
    let best: { w: number; action: Action } | null = null;
    if (state.coins >= cost) {
      state.stall!.offer.forEach((id, index) => {
        if (!id) return;
        const fresh = !state.box.some((c) => c?.id === id);
        let slots: (number | undefined)[] = [undefined];
        if (fresh && isFull(state)) {
          // Give up whichever charm is missed least.
          slots = state.box
            .map((_, slot) => ({ slot, w: worth(state.box.map((c, i) => (i === slot ? { id, level: 1, value: 0 } : c)), state) }))
            .sort((a, b) => b.w - a.w)
            .slice(0, 2)
            .map((o) => o.slot);
        }
        for (const slot of slots) {
          const action: Action = { type: 'take', index, ...(slot === undefined ? {} : { slot }) };
          const next = step(state, action).state;
          const w = judge(next.box, next);
          if (!best || w > best.w) best = { w, action };
        }
      });
    }
    const found = best as { w: number; action: Action } | null;
    const gain = found ? found.w / now : 0;
    if (found && gain > (cost ? 1.08 : 1.05)) return found.action;
    if (state.coins >= rerollCost(state) + (cost ? CHARM_PRICE : 0) && state.stall!.rerolls < 3) return { type: 'reroll' };
    return found && !cost && gain > 1 ? found.action : { type: 'leave' };
  },
};

export const STRATEGIES = {
  none: { name: 'no charms', orders: false, shop: () => ({ type: 'leave' }) } as Strategy,
  random: { name: 'random, not arranged', orders: false, shop: anything } as Strategy,
  randomOrdered: { name: 'random, arranged', orders: true, shop: anything } as Strategy,
  growing: wants('growing + retrigger', ['scholar', 'echo', 'shadow', 'devoted', 'nerve', 'brink', 'stair', 'line', 'touch']),
  coins: wants('coins', ['granary', 'purse', 'fortune', 'every', 'echo', 'shadow', 'line', 'stair'], 10),
  many: wants('many at once', ['many', 'bridge', 'every', 'echo', 'vigor', 'shadow', 'stair', 'line']),
  brink: wants('last step', ['brink', 'nerve', 'patience', 'shadow', 'echo', 'stair', 'line']),
  cells: wants('positions', ['touch', 'line', 'stair', 'shadow', 'echo', 'every', 'fortune']),
  reader,
} satisfies Record<string, Strategy>;
