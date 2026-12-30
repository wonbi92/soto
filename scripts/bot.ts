/** Players for the simulation and the browser check. */
import { CHARMS, CHARM_BY_ID, matesOf } from '../src/content';
import { hitCount, step, type Action, type CharmId, type GameState } from '../src/core';

export const lanesOf = (s: GameState): number[] => s.lanes.flatMap((l, i) => (l.length ? [i] : []));

/** How well things stand: what is left to do against the steps left to do it. */
function worth(s: GameState, spirit: number): number {
  if (s.status === 'won' || s.spirit !== spirit) return 1e6 + s.spare.at(-1)! * 100;
  if (s.status === 'lost') return -1e5 - hitCount(s.cells);
  return s.steps * 9 - hitCount(s.cells);
}
function ahead(s: GameState, spirit: number, depth: number): number {
  if (!depth || s.status !== 'play' || s.spirit !== spirit) return worth(s, spirit);
  return Math.max(...lanesOf(s).map((lane) => ahead(step(s, { type: 'send', lane }).state, spirit, depth - 1)));
}
/** Looks `depth` moves ahead; everything it uses is on the screen. */
export function think(s: GameState, depth: number): number {
  let best = -Infinity;
  let pick = 0;
  for (const lane of lanesOf(s)) {
    const v = ahead(step(s, { type: 'send', lane }).state, s.spirit, depth - 1);
    if (v > best) [best, pick] = [v, lane];
  }
  return pick;
}

/** Picks a charm: an index into the offer. */
export type Pick = (s: GameState, rand: (n: number) => number) => number;
const best = (s: GameState, score: (id: CharmId) => number): number => s.offer.reduce((b, id, i) => (score(id) > score(s.offer[b]!) ? i : b), 0);
const count = (s: GameState, id: CharmId): number => s.cells.filter((p) => p?.kind === CHARM_BY_ID[id].kind).length;
const mates = (s: GameState, id: CharmId): number => matesOf(id).filter((m) => s.charms.some((c) => c.id === m)).length;

export const PICKS: Record<string, Pick> = {
  random: (s, rand) => rand(s.offer.length),
  apart: (s) => best(s, (id) => -mates(s, id)),
  joined: (s) => best(s, (id) => mates(s, id) * 100 + count(s, id)),
};
/** Thinks each charm through against the spirit that already stands there, as a careful player can. */
export const careful: Pick = (s) => {
  const tried = s.offer.map((id, index) => {
    let t = step(s, { type: 'take', index }).state;
    while (t.status === 'play' && t.spirit === s.spirit) t = step(t, { type: 'send', lane: think(t, 1) }).state;
    const score = t.status === 'lost' ? -hitCount(t.cells) : t.spare.at(-1)! * 10;
    return score + mates(s, id) * 8;
  });
  return tried.indexOf(Math.max(...tried));
};
/** Leans to one family of charms, whatever the spirit looks like. */
export const family = (ids: CharmId[]): Pick => (s) => best(s, (id) => (ids.includes(id) ? 1000 : 0) + mates(s, id) * 10);
export const FAMILIES: Record<string, CharmId[]> = {
  love: ['tie', 'twin', 'crush', 'burst'],
  wealth: ['coin', 'roll', 'gild', 'kite'],
  study: ['streak', 'grow', 'pals', 'gild'],
  health: ['post', 'vine', 'rest', 'spark'],
  ward: ['burst', 'spark', 'kite', 'tie'],
};
export const decide = (s: GameState, pick: Pick, depth: number, rand: (n: number) => number = () => 0): Action =>
  s.status === 'offer' ? { type: 'take', index: pick(s, rand) } : { type: 'send', lane: think(s, depth) };
export const ALL = CHARMS.map((c) => c.id);
