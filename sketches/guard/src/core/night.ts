import { CHARGE, DOOR, OWN, isPair, links, pairKey, reach, sweep } from './rules';
import type { Grid, Lane, Link, NightEvent, NightReport, Wisp } from './types';

/** The two talismans of a link, whatever places they are on. */
export const pairId = (grid: Grid, link: Link): string => [grid[link.a]!.id, grid[link.b]!.id].sort((x, y) => x - y).join('-');

/**
 * Plays one night out. Every beat: all 액 go one row down, every talisman strikes once, full pairs go off.
 * With `only`, pairs of other kinds do nothing (for measuring what a pair is worth).
 */
export function resolveNight(night: number, grid: Grid, wisps: readonly Wisp[], only?: readonly string[]): NightReport {
  const hp = wisps.map((w) => w.hp);
  const all = links(grid);
  const pairs = all.filter((l) => isPair(l) && (!only || only.includes(pairKey(l.kinds)))).map((link) => ({ ...link, id: pairId(grid, link), cells: sweep(link), charge: CHARGE - 1 }));
  const doubled = new Set(all.filter((l) => !isPair(l)).flatMap((l) => [l.a, l.b]));
  const report: NightReport = {
    night,
    grid: grid.map((c) => c && { ...c }),
    beats: [],
    leaks: [0, 1, 2].map(() => [0, 0, 0, 0, 0]),
    broken: [],
    work: {},
    pairWork: {},
    bursts: {},
  };
  for (const c of grid) if (c) report.work[c.id] = 0;
  for (const p of pairs) report.pairWork[p.id] = 0;
  const held = [0, 0, 0];
  const last = Math.max(0, ...wisps.map((w) => w.at)) + 3;

  for (let beat = 0; beat <= last; beat++) {
    const events: NightEvent[] = [];
    /** The place a wisp is over now, or -1. */
    const over = wisps.map((w, i) => (hp[i]! > 0 && beat >= w.at && beat < w.at + 3 ? (beat - w.at) * 3 + w.lane : -1));
    wisps.forEach((w, i) => {
      if (hp[i]! <= 0 || beat !== w.at + 3) return;
      report.leaks[w.lane]![w.kind]!++;
      const broke = ++held[w.lane]! === DOOR + 1;
      if (broke) report.broken.push(w.lane);
      events.push({ type: 'leak', wisp: i, lane: w.lane, broke });
    });
    const strike = (i: number, dmg: number): number => {
      const done = Math.min(dmg, hp[i]!);
      hp[i]! -= dmg;
      return done;
    };
    const charge = (place: number, except?: object) => {
      for (const p of pairs) if (p !== except && (p.a === place || p.b === place)) p.charge++;
    };

    grid.forEach((c, from) => {
      if (!c) return;
      let best = -1;
      let score = -1;
      for (const [i, at] of over.entries()) {
        if (at < 0 || hp[i]! <= 0 || !reach(from, c.kind).includes(at)) continue;
        // Its own colour first, then the one nearest to the door.
        const s = (wisps[i]!.kind === c.kind ? 10 : 0) + Math.floor(at / 3);
        if (s > score) [best, score] = [i, s];
      }
      if (best < 0) return;
      const own = wisps[best]!.kind === c.kind;
      const dmg = (own ? OWN : 1) * (doubled.has(from) ? 2 : 1);
      report.work[c.id]! += strike(best, dmg);
      events.push({ type: 'hit', from, wisp: best, at: over[best]!, dmg, own, gone: hp[best]! <= 0 });
      if (own) charge(from);
    });

    // A pair that goes off strikes for both of its talismans, so it charges the pairs next to it.
    const fired = new Set<object>();
    for (let next = true; next; ) {
      next = false;
      for (const p of pairs) {
        if (fired.has(p) || p.charge < CHARGE) continue;
        const hits = over.flatMap((at, i) => (at >= 0 && hp[i]! > 0 && p.kinds.includes(wisps[i]!.kind) && p.cells.includes(at) ? [i] : []));
        if (!hits.length) continue; // It waits for something to sweep.
        fired.add(p);
        p.charge = 0;
        next = true;
        const key = pairKey(p.kinds);
        report.bursts[key] = (report.bursts[key] ?? 0) + 1;
        events.push({
          type: 'burst', a: p.a, b: p.b, kinds: p.kinds, cells: p.cells, chain: fired.size,
          hits: hits.map((i) => {
            report.pairWork[p.id]! += strike(i, OWN);
            return { wisp: i, at: over[i]!, gone: hp[i]! <= 0 };
          }),
        });
        charge(p.a, p);
        charge(p.b, p);
      }
    }
    report.beats.push(events);
  }
  report.broken.sort((a: Lane, b: Lane) => a - b);
  return report;
}
