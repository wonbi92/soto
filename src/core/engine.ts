import { CHARMS, CHARM_BY_ID, SPIRITS } from '../content';
import { isCell } from './grid';
import { randomInt } from './rng';
import { groupOf, hasBridge, scoreGroup, stepsTaken } from './score';
import {
  CELLS, HEALTH, type Action, type ActionError, type GameEvent, type GameState, type Group, type Kind, type Mode, type StepResult,
} from './types';

export const START_COINS = 4;
export const BANISH_COINS = 3;
/** Coins for leaving the stall without its free charm. */
export const LEAVE_COINS = 3;
export const CHARM_PRICE = 6;
export const OFFER_SIZE = 3;
export const HAND = 6;
export const QUEUE = 3;

export const rerollCost = (state: GameState): number => 3 + (state.stall?.rerolls ?? 0);
export const priceNow = (state: GameState): number => (state.stall?.free ? 0 : CHARM_PRICE);
export const isFull = (state: GameState): boolean => state.box.every(Boolean);
/** Whether the spirit is on its way and the player can only look on. */
export const isFixed = (state: GameState): boolean => state.mode === 'watch' && state.status === 'play' && stepsTaken(state) > 0;

const drawOrb = (seed: number, index: number): Kind => randomInt(seed, 'orb', index, 5) as Kind;

/** Group sizes and lucks all come from the seed. Two chances in seven repeat the luck before. */
const SIZES = [1, 2, 2, 3, 3, 4, 4, 5, 5];
function planFor(seed: number, spirit: number): Group[] {
  const groups: Group[] = [];
  for (let i = 0; i < SPIRITS[spirit]!.steps; i++) {
    const at = (spirit * 16 + i) * 2;
    const roll = randomInt(seed, 'group', at, 7);
    const kind = (roll < 5 ? roll : (groups[i - 1]?.kind ?? roll - 5)) as Kind;
    const count = SIZES[randomInt(seed, 'group', at + 1, SIZES.length)]!;
    groups.push({ kind, count, health: kind === HEALTH ? count : 0 });
  }
  return groups;
}

/** Whether one of the first moves makes this charm change the score while it is alone in the box. */
function firesNow(state: GameState, id: string): boolean {
  const alone = { ...state, box: state.box.map((_, i) => (i ? null : { id, level: 1, value: 0 })) };
  const groups = state.mode === 'hand' ? ([0, 1, 2, 3, 4] as Kind[]).map((k) => groupOf(alone, k)) : state.plan;
  return groups.some((g) => g && scoreGroup(alone, g).fires.length > 0);
}

/** Lays out three different charms. After a reroll, none of the ones just shown, as long as enough others are left. */
function deal(state: GameState, events: GameEvent[]): void {
  const stall = state.stall!;
  const opening = state.moves === 0;
  const fits = CHARMS.filter((c) => {
    if (c.mode && c.mode !== state.mode) return false;
    return opening ? c.opener && firesNow(state, c.id) : c.up > 0 || !state.box.some((own) => own?.id === c.id);
  }).map((c) => c.id);
  const others = fits.filter((id) => !stall.offer.includes(id));
  const pool = others.length >= OFFER_SIZE ? others : fits;
  const offer: string[] = [];
  while (offer.length < OFFER_SIZE && pool.length) offer.push(...pool.splice(randomInt(state.seed, 'offer', state.offered++, pool.length), 1));
  stall.offer = offer;
  events.push({ type: 'offered', offer: [...offer] });
}

function openStall(state: GameState, spirit: number, events: GameEvent[]): void {
  state.status = 'stall';
  state.spirit = spirit;
  state.left = SPIRITS[spirit]!.luck[state.mode];
  state.steps = SPIRITS[spirit]!.steps;
  state.plan = state.mode === 'watch' ? planFor(state.seed, spirit) : [];
  state.stall = { offer: [], free: true, rerolls: 0 };
  deal(state, events);
}

export function createGame(seed: number, mode: Mode = 'hand'): GameState {
  const orbs = mode === 'hand' ? Array.from({ length: HAND + QUEUE }, (_, i) => drawOrb(seed, i)) : [];
  const state: GameState = {
    seed,
    mode,
    status: 'stall',
    hand: orbs.slice(0, HAND),
    queue: orbs.slice(HAND),
    plan: [],
    drawn: orbs.length,
    offered: 0,
    spirit: 0,
    left: 0,
    steps: 0,
    box: Array.from({ length: CELLS }, () => null),
    coins: START_COINS,
    prevKind: null,
    moves: 0,
    stall: null,
    best: null,
  };
  openStall(state, 0, []);
  return state;
}

/** Sends one group out: scores it, moves the spirit, and pays when it is banished. */
function sendOut(state: GameState, group: Group, events: GameEvent[]): void {
  const breakdown = scoreGroup(state, group);
  const { total, points, mult, kind, count } = breakdown;
  events.push({ type: 'scored', breakdown });
  state.moves++;
  state.prevKind = kind;
  state.coins = breakdown.coins;
  state.box.forEach((c, i) => c && (c.value = breakdown.values[i]!));
  if (total > (state.best?.total ?? 0)) state.best = { total, points, mult, kind, count };

  const from = state.left;
  state.left = Math.max(0, from - total);
  events.push({ type: 'hit', from, to: state.left });
  state.steps--;

  if (state.mode === 'hand') {
    const bridged = kind !== HEALTH && hasBridge(state.box);
    state.hand = state.hand.filter((k) => k !== kind && !(bridged && k === HEALTH));
    const orbs: Kind[] = [];
    while (state.hand.length < HAND) {
      const orb = state.queue.shift()!;
      state.queue.push(drawOrb(state.seed, state.drawn++));
      state.hand.push(orb);
      orbs.push(orb);
    }
    events.push({ type: 'refilled', orbs });
  }

  if (state.left > 0) {
    events.push({ type: 'stepped', steps: state.steps });
    if (state.steps === 0) {
      state.status = 'lost';
      events.push({ type: 'lost' });
    }
    return;
  }
  const coins = BANISH_COINS + state.steps;
  state.coins += coins;
  events.push({ type: 'banished', spirit: state.spirit, coins, stepsLeft: state.steps });
  if (state.spirit === SPIRITS.length - 1) {
    state.status = 'won';
    events.push({ type: 'won' });
  } else openStall(state, state.spirit + 1, events);
}

/** Applies one action. The given state is never changed; on an error it comes back as it was. */
export function step(before: GameState, action: Action): StepResult {
  const refuse = (error: ActionError): StepResult => ({ state: before, events: [], error });
  const state = structuredClone(before);
  const events: GameEvent[] = [];
  const { status, stall, box } = state;

  switch (action.type) {
    case 'play': {
      if (status !== 'play' || state.mode !== 'hand') return refuse('not-now');
      const group = groupOf(state, action.kind);
      if (!group) return refuse('no-orbs');
      sendOut(state, group, events);
      break;
    }

    case 'next': {
      const group = state.plan[stepsTaken(state)];
      if (status !== 'play' || !group) return refuse('not-now');
      sendOut(state, group, events);
      break;
    }

    case 'swap': {
      if ((status !== 'play' && status !== 'stall') || isFixed(state)) return refuse('not-now');
      const { from, to } = action;
      if (!isCell(from) || !isCell(to) || !box[from]) return refuse('bad-slot');
      [box[from], box[to]] = [box[to]!, box[from]!];
      break;
    }

    case 'take': {
      if (status !== 'stall' || !stall) return refuse('not-now');
      const id = stall.offer[action.index];
      if (!id) return refuse('bad-slot');
      const cost = priceNow(state);
      if (state.coins < cost) return refuse('no-coins');
      let slot = box.findIndex((c) => c?.id === id);
      const upgraded = slot >= 0;
      let sentAway: string | null = null;
      if (upgraded) box[slot]!.level++;
      else {
        const full = isFull(state);
        slot = action.slot ?? (full ? -1 : box.indexOf(null));
        if (!isCell(slot) || (box[slot] && !full)) return refuse('bad-slot');
        sentAway = box[slot]?.id ?? null;
        box[slot] = { id: CHARM_BY_ID[id]!.id, level: 1, value: 0 };
      }
      state.coins -= cost;
      stall.free = false;
      stall.offer[action.index] = null;
      events.push({ type: 'took', id, slot, upgraded, cost, sentAway });
      break;
    }

    case 'reroll': {
      if (status !== 'stall') return refuse('not-now');
      const cost = rerollCost(state);
      if (state.coins < cost) return refuse('no-coins');
      state.coins -= cost;
      stall!.rerolls++;
      deal(state, events);
      break;
    }

    case 'leave': {
      if (status !== 'stall') return refuse('not-now');
      const coins = stall!.free ? LEAVE_COINS : 0;
      state.coins += coins;
      state.stall = null;
      state.status = 'play';
      events.push({ type: 'left', coins });
      break;
    }
  }
  return { state, events };
}
