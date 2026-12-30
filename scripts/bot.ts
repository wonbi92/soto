import { step, type GameEvent, type GameState, type Kind } from '../src/core';

export interface Play { won: boolean; taps: number; ignitions: number; best: number; peak: number; burnt: number; pairs: Kind[][]; order: number[] }
type Pick = (s: GameState, moves: Move[]) => Move;
export interface Move { lane: number; state: GameState; events: GameEvent[] }

export const movesOf = (s: GameState): Move[] =>
  s.status !== 'playing' ? [] : [0, 1, 2].filter((l) => s.lanes[l]?.length).map((lane) => ({ lane, ...step(s, { type: 'tap', lane }) }));
export const held = (s: GameState): number => s.slots.filter(Boolean).length;
export const tagsLeft = (s: GameState): number => s.tags.reduce<number>((n, t) => n + (t === null ? 0 : 1), 0);
const fires = (m: Move): number => m.events.filter((e) => e.type === 'ignite').length;

/** The two lucks of every fire that was passed on, lower first. */
export const pairsOf = (events: GameEvent[]): Kind[][] => events.flatMap((e) => (e.type === 'ignite' && e.shapes.length > 1 ? [[...e.shapes].sort()] : []));

function run(start: GameState, pick: Pick): Play {
  let s = start;
  const out: Play = { won: false, taps: 0, ignitions: 0, best: 0, peak: 0, burnt: 0, pairs: [], order: [] };
  while (s.status === 'playing') {
    const moves = movesOf(s);
    if (!moves.length) throw new Error('no move left');
    const m = pick(s, moves);
    const n = fires(m);
    out.ignitions += n;
    out.best = Math.max(out.best, n);
    out.pairs.push(...pairsOf(m.events));
    out.burnt += m.events.filter((e) => e.type === 'burn').length;
    out.order.push(m.lane);
    s = m.state;
    out.peak = Math.max(out.peak, held(s));
  }
  return { ...out, won: s.status === 'won', taps: s.taps.length };
}

export const random = (s: GameState, rng: (n: number) => number): Play => run(s, (_, moves) => moves[rng(moves.length)]!);

/** Keeps slots free and never looks further than the tap at hand; ties are broken by chance. */
export const safe = (s: GameState, rng: (n: number) => number): Play =>
  run(s, (_, moves) => {
    const score = (m: Move) => (m.state.status === 'won' ? 1e6 : -held(m.state) * 1000 - tagsLeft(m.state));
    const top = Math.max(...moves.map(score));
    const best = moves.filter((m) => score(m) === top);
    return best[rng(best.length)]!;
  });

/** Looks `depth` taps past the next one and likes fire: it plays buried colours on purpose, but not into a loss. */
export function bold(start: GameState, depth = 2, most = Infinity): Play {
  const value = (m: Move, d: number, fire: number): number => {
    const f = fire + fires(m) * 6 + pairsOf(m.events).length * 4 + m.events.filter((e) => e.type === 'burn').length;
    const crowd = held(m.state) > most ? 1000 * (held(m.state) - most) : 0;
    if (m.state.status === 'lost') return -1e6;
    if (m.state.status === 'won' || d === 0) return f * 3 - tagsLeft(m.state) * 0.3 - (held(m.state) === m.state.slots.length - 1 ? 4 : 0) - crowd;
    return Math.max(...movesOf(m.state).map((n) => value(n, d - 1, f))) - crowd;
  };
  return run(start, (_, moves) => {
    const scored = moves.map((m) => [m, value(m, depth, 0)] as const);
    return scored.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  });
}

/** The way the owner plays: parks one or two on purpose, reads the lanes to choose, and never risks a third. */
export const duo = (start: GameState): Play => bold(start, 2, 2);

/** Searches for a winning order without any help. Null when there is none. */
export function solve(start: GameState, budget = 200_000): number[] | null {
  const seen = new Set<string>();
  let left = budget;
  const go = (s: GameState): number[] | null => {
    if (s.status === 'won') return s.taps;
    if (s.status === 'lost') return null;
    const key = JSON.stringify([s.lanes.map((l) => l.length), s.slots.filter(Boolean).map((t) => [t!.kind, t!.left]), s.tags]);
    if (seen.has(key)) return null;
    seen.add(key);
    if (--left < 0) throw new Error('solver budget spent');
    for (const m of movesOf(s).sort((a, b) => held(a.state) - held(b.state) || tagsLeft(a.state) - tagsLeft(b.state))) {
      const found = go(m.state);
      if (found) return found;
    }
    return null;
  };
  return go(start);
}

/** Every order of taps, by distinct state: how a level can end, and the fewest ignitions of any way through. */
export function exhaust(start: GameState, limit = 400_000): { losable: boolean; minIgnitions: number; minPairs: number; states: number } {
  const memo = new Map<string, [number, number]>();
  let losable = false;
  const go = (s: GameState): [number, number] => {
    if (s.status === 'lost') losable = true;
    if (s.status !== 'playing') return [0, 0];
    const key = JSON.stringify([s.lanes.map((l) => l.length), s.slots.map((t) => t && [t.id, t.kind, t.left]), s.tags]);
    const known = memo.get(key);
    if (known !== undefined) return known;
    if (memo.size > limit) throw new Error('too many states');
    const ways = movesOf(s).map((m) => {
      const [f, p] = go(m.state);
      return [fires(m) + f, pairsOf(m.events).length + p] as const;
    });
    const best: [number, number] = [Math.min(...ways.map((w) => w[0])), Math.min(...ways.map((w) => w[1]))];
    memo.set(key, best);
    return best;
  };
  const [minIgnitions, minPairs] = go(start);
  return { losable, minIgnitions, minPairs, states: memo.size };
}
