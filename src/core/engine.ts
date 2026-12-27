import { CHARMS, SPIRITS } from '../content';
import { drawOrb, hasMove, longestPaths, refill, reshuffle } from './board';
import { randomInt } from './rng';
import { hasBridge, scoreMove } from './score';
import { CELLS, MAX_CHARMS, type Action, type ActionError, type GameEvent, type GameState, type StepResult } from './types';

export const START_COINS = 4;
export const BANISH_COINS = 3;
/** Coins for leaving the stall without its free charm. */
export const LEAVE_COINS = 3;
export const CHARM_PRICE = 6;
export const OFFER_SIZE = 3;

export const rerollCost = (state: GameState): number => 3 + (state.stall?.rerolls ?? 0);
export const priceNow = (state: GameState): number => (state.stall?.free ? 0 : CHARM_PRICE);

/** Shuffles the board when nothing on it can be linked. */
function ensureMove(state: GameState, events: GameEvent[]): void {
  const bridges = hasBridge(state.charms);
  if (hasMove(state.board, bridges)) return;
  Object.assign(state, reshuffle(state.board, state.seed, state.shuffled, bridges));
  events.push({ type: 'shuffled' });
}

/** Whether some move on the board makes this charm change the score while it is alone. */
function firesNow(state: GameState, id: string): boolean {
  const alone = { ...state, charms: [{ id, level: 1, value: 0 }] };
  return longestPaths(state.board).some((path) => (scoreMove(alone, path.slice(0, 3))?.fires.length ?? 0) > 0);
}

/** Lays out three different charms. After a reroll, none of the ones just shown, as long as enough others are left. */
function deal(state: GameState, events: GameEvent[]): void {
  const stall = state.stall!;
  const opening = state.moves === 0;
  const fits = CHARMS.filter((c) =>
    opening ? c.opener && firesNow(state, c.id) : c.up > 0 || !state.charms.some((own) => own.id === c.id),
  ).map((c) => c.id);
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
  state.left = SPIRITS[spirit]!.luck;
  state.steps = SPIRITS[spirit]!.steps;
  state.stall = { offer: [], free: true, rerolls: 0 };
  deal(state, events);
}

export function createGame(seed: number): GameState {
  const state: GameState = {
    seed,
    status: 'stall',
    board: Array.from({ length: CELLS }, (_, i) => drawOrb(seed, i)),
    drawn: CELLS,
    shuffled: 0,
    offered: 0,
    spirit: 0,
    left: 0,
    steps: 0,
    charms: [],
    coins: START_COINS,
    prevKind: null,
    moves: 0,
    stall: null,
    best: null,
  };
  ensureMove(state, []);
  openStall(state, 0, []);
  return state;
}

/** Applies one action. The given state is never changed; on an error it comes back as it was. */
export function step(before: GameState, action: Action): StepResult {
  const refuse = (error: ActionError): StepResult => ({ state: before, events: [], error });
  const state = structuredClone(before);
  const events: GameEvent[] = [];
  const pay = (cost: number): void => {
    state.coins -= cost;
  };

  switch (action.type) {
    case 'move': {
      if (state.status !== 'play') return refuse('not-now');
      const breakdown = scoreMove(state, action.path);
      if (!breakdown) return refuse('bad-path');
      const { total, points, mult, kind, count } = breakdown;
      events.push({ type: 'scored', path: [...action.path], breakdown });
      state.moves++;
      state.prevKind = kind;
      state.coins = breakdown.coins;
      state.charms.forEach((c, i) => (c.value = breakdown.values[i]!));
      if (total > (state.best?.total ?? 0)) state.best = { total, points, mult, kind, count };

      const from = state.left;
      state.left = Math.max(0, from - total);
      events.push({ type: 'hit', from, to: state.left });
      state.steps--;

      const filled = refill(state.board, action.path, state.seed, state.drawn);
      state.board = filled.board;
      state.drawn = filled.drawn;
      events.push({ type: 'refilled', falls: filled.falls });
      ensureMove(state, events);

      if (state.left > 0) {
        events.push({ type: 'stepped', steps: state.steps });
        if (state.steps === 0) {
          state.status = 'lost';
          events.push({ type: 'lost' });
        }
        break;
      }
      const coins = BANISH_COINS + state.steps;
      state.coins += coins;
      events.push({ type: 'banished', spirit: state.spirit, coins, stepsLeft: state.steps });
      if (state.spirit === SPIRITS.length - 1) {
        state.status = 'won';
        events.push({ type: 'won' });
      } else openStall(state, state.spirit + 1, events);
      break;
    }

    case 'order': {
      if (state.status !== 'play' && state.status !== 'stall') return refuse('not-now');
      const inRow = (n: number): boolean => Number.isInteger(n) && n >= 0 && n < state.charms.length;
      if (!inRow(action.from) || !inRow(action.to)) return refuse('bad-slot');
      state.charms.splice(action.to, 0, ...state.charms.splice(action.from, 1));
      break;
    }

    case 'take': {
      const { stall } = state;
      if (state.status !== 'stall' || !stall) return refuse('not-now');
      const id = stall.offer[action.index];
      if (!id) return refuse('bad-slot');
      const cost = priceNow(state);
      if (state.coins < cost) return refuse('no-coins');
      let slot = state.charms.findIndex((c) => c.id === id);
      const upgraded = slot >= 0;
      let sentAway: string | null = null;
      if (upgraded) state.charms[slot]!.level++;
      else {
        const charm = { id, level: 1, value: 0 };
        slot = state.charms.length;
        if (slot < MAX_CHARMS) state.charms.push(charm);
        else {
          slot = action.replace ?? -1;
          if (!state.charms[slot]) return refuse('bad-slot');
          sentAway = state.charms[slot]!.id;
          state.charms[slot] = charm;
        }
      }
      pay(cost);
      stall.free = false;
      stall.offer[action.index] = null;
      events.push({ type: 'took', id, slot, upgraded, cost, sentAway });
      break;
    }

    case 'reroll': {
      if (state.status !== 'stall') return refuse('not-now');
      const cost = rerollCost(state);
      if (state.coins < cost) return refuse('no-coins');
      pay(cost);
      state.stall!.rerolls++;
      deal(state, events);
      break;
    }

    case 'leave': {
      if (state.status !== 'stall') return refuse('not-now');
      const coins = state.stall!.free ? LEAVE_COINS : 0;
      state.coins += coins;
      state.stall = null;
      state.status = 'play';
      events.push({ type: 'left', coins });
      // Giving up the bridging charm can leave nothing to link.
      ensureMove(state, events);
      break;
    }
  }
  return { state, events };
}
