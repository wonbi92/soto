import { pairId, resolveNight } from './night';
import { isPair, links, reach } from './rules';
import { nightDef } from './seed';
import type { Charm, Grid, Kind, Lane, NightReport, Run, Wisp } from './types';

const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
const most = (list: readonly number[]): number => list.indexOf(Math.max(...list));
export const touches = (place: number, kind: Kind, lane: Lane): boolean => reach(place, kind).some((c) => c % 3 === lane);

/** Lanterns lost first, then what came through. */
export const nightCost = (night: number, grid: Grid, wisps: readonly Wisp[]): number => {
  const r = resolveNight(night, grid, wisps);
  return r.broken.length * 1000 + sum(r.leaks.flat());
};
/** Swaps talismans about as long as a swap helps; a good arrangement, not surely the best. */
export function rearranged(night: number, grid: Grid, wisps: readonly Wisp[], rounds = 6, enough = 0): { grid: Grid; cost: number } {
  let now = grid;
  let cost = nightCost(night, now, wisps);
  for (let i = 0; i < rounds && cost > enough; i++) {
    let next: Grid | null = null;
    for (let a = 0; a < 9; a++)
      for (let b = a + 1; b < 9; b++) {
        if (!now[a] && !now[b]) continue;
        const tried = [...now];
        [tried[a], tried[b]] = [tried[b]!, tried[a]!];
        const c = nightCost(night, tried, wisps);
        if (c < cost) [next, cost] = [tried, c];
      }
    if (!next) break;
    now = next;
  }
  return { grid: now, cost };
}

export interface Leak {
  lane: Lane;
  kind: Kind;
  /** 액 of that luck in that lane. */
  count: number;
}
/** The worst way in, and the colour most of it was. Null when nothing came through. */
export function worstLeak(report: NightReport): Leak | null {
  const lanes = report.leaks.map(sum);
  if (!sum(lanes)) return null;
  const lane = most(lanes) as Lane;
  const kind = most(report.leaks[lane]!) as Kind;
  return { lane, kind, count: report.leaks[lane]![kind]! };
}

export interface Loss extends Leak {
  /** Lucks of the talismans whose reach touches the lane. */
  guards: Kind[];
  /** How many of those are of the colour that got past, and how many of that colour hang elsewhere. */
  own: number;
  elsewhere: number;
  /** What did the least for the nights it was up: one place, or the two of a pair that never swept anything. */
  weakest: { places: number[]; kinds: Kind[]; never: boolean };
  /**
   * What would have held the last night: one talisman elsewhere (`to`), the same talismans all moved about,
   * or another pick on an earlier day. Null when none was found.
   */
  fix: { type: 'one'; kind: Kind; from: number; to: number } | { type: 'move' } | { type: 'pick'; night: number; had: Kind; take: Kind } | null;
}

/** Why the run was lost, from its last night and the work done over all of them. */
export function explainLoss(run: Run): Loss {
  const last = run.reports.at(-1)!;
  const { grid, night } = last;
  const leak = worstLeak(last)!;
  const up = grid.flatMap((c, place) => (c ? [{ ...c, place }] : []));
  const guarding = up.filter((c) => touches(c.place, c.kind, leak.lane));
  const own = guarding.filter((c) => c.kind === leak.kind).length;

  const work = (c: Charm): number => sum(run.reports.map((r) => r.work[c.id] ?? 0)) / (night - c.id + 1);
  const idle = [...up].sort((a, b) => work(a) - work(b))[0]!;
  let weakest: Loss['weakest'] = { places: [idle.place], kinds: [idle.kind], never: work(idle) === 0 };
  if (!weakest.never) {
    const dud = links(grid).filter(isPair).find((l) => {
      const seen = run.reports.flatMap((r) => r.pairWork[pairId(grid, l)] ?? []);
      return seen.length > 1 && sum(seen) === 0;
    });
    if (dud) weakest = { places: [dud.a, dud.b], kinds: dud.kinds, never: true };
  }

  const { wisps } = nightDef(run.seed, night);
  const holds = (tried: Grid, rounds: number): boolean => rearranged(night, tried, wisps, rounds, 999).cost < 1000;
  const oneMove = (): Loss['fix'] => {
    // The colour that got past first, then the others.
    for (const c of [...up].sort((x, y) => Number(y.kind === leak.kind) - Number(x.kind === leak.kind)))
      for (let to = 0; to < 9; to++) {
        const tried = [...grid];
        [tried[c.place], tried[to]] = [tried[to]!, tried[c.place]!];
        if (to !== c.place && holds(tried, 0)) return { type: 'one', kind: c.kind, from: c.place, to };
      }
    return holds(grid, 6) ? { type: 'move' } : null;
  };
  const otherPick = (): Loss['fix'] => {
    const order = [idle, ...up.filter((x) => x !== idle).sort((x, y) => y.id - x.id)];
    const swaps = order.flatMap((c) => nightDef(run.seed, c.id).offer.filter((k) => k !== c.kind).map((take) => ({ c, take })));
    for (const { c, take } of swaps.sort((x, y) => Number(y.take === leak.kind) - Number(x.take === leak.kind)))
      if (holds(grid.map((x) => (x?.id === c.id ? { id: c.id, kind: take } : x)), 3)) return { type: 'pick', night: c.id, had: c.kind, take };
    return null;
  };
  // Without a single talisman of the colour that got past, the pick is what to rethink.
  const lacking = own === 0 && !up.some((c) => c.kind === leak.kind);
  const fix = lacking ? otherPick() ?? oneMove() : oneMove() ?? otherPick();
  return { ...leak, guards: [...new Set(guarding.map((c) => c.kind))], own, elsewhere: up.filter((c) => c.kind === leak.kind).length - own, weakest, fix };
}
