import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CHARGE, DOOR, NIGHTS, OWN, SHAPES, explainLoss, links, nightDef, newRun, pairName, reach, resolveNight, step, sweep,
  type Grid, type Kind, type Wisp,
} from '../src/core';
import { careful, colour, play, random } from '../scripts/bots';

/** `house({ 4: 1 })` has a 재물 talisman in the middle. */
const house = (at: Record<number, Kind>): Grid => Array.from({ length: 9 }, (_, i) => (i in at ? { id: i + 1, kind: at[i]! } : null));
const wisp = (lane: 0 | 1 | 2, kind: Kind, at = 0, hp = OWN): Wisp => ({ lane, kind, at, hp });
const leaks = (grid: Grid, wisps: Wisp[]) => resolveNight(1, grid, wisps).leaks.flat().reduce((a, b) => a + b, 0);

describe('reach', () => {
  it('follows the shape of each luck inside the nine places', () => {
    expect(reach(4, 0)).toEqual([0, 2, 4, 6, 8]);
    expect(reach(3, 1)).toEqual([3, 4, 5]);
    expect(reach(2, 2)).toEqual([2, 5, 8]);
    expect(reach(4, 3)).toEqual([1, 3, 4, 5, 7]);
    expect(reach(0, 4)).toEqual([0, 2, 5, 6, 7, 8]);
    expect(reach(4, 4)).toEqual([4]);
  });
  it('has shapes that are the same mirrored and turned upside down', () => {
    for (const shape of Object.values(SHAPES)) {
      const set = new Set(shape.map(String));
      for (const [x, y] of shape) expect(set.has(String([-x, y])) && set.has(String([x, -y]))).toBe(true);
    }
  });
});

describe('a night', () => {
  it('stops its own colour with one blow and another colour with many', () => {
    expect(leaks(house({ 0: 2 }), [wisp(0, 2)])).toBe(0);
    expect(leaks(house({ 0: 2 }), [wisp(0, 1)])).toBe(1);
    expect(leaks(house({ 0: 2 }), [wisp(1, 2)])).toBe(1);
  });
  it('the door holds two in a lane, a third breaks it', () => {
    const three = [0, 1, 2].map((at) => wisp(1, 0, at));
    expect(resolveNight(1, house({}), three.slice(0, DOOR)).broken).toEqual([]);
    expect(resolveNight(1, house({}), three).broken).toEqual([1]);
  });
  it('two lucks side by side sweep both colours at once, over the reach of both', () => {
    const grid = house({ 3: 1, 4: 3 });
    const [link] = links(grid);
    expect(pairName(link!.kinds)).toBe('금덩굴');
    expect(sweep(link!)).toEqual([1, 3, 4, 5, 7]);
    const crowd = [wisp(1, 1), wisp(1, 1), wisp(1, 3), wisp(1, 3)];
    const report = resolveNight(1, grid, crowd);
    expect(report.bursts['13']).toBe(1);
    expect(report.beats.flat().find((e) => e.type === 'burst')!.hits.length).toBeGreaterThan(1);
    expect(leaks(grid, crowd)).toBe(0);
    expect(resolveNight(1, grid, crowd, []).bursts).toEqual({});
  });
  it('a full pair waits while there is nothing of its colours to sweep', () => {
    const grid = house({ 0: 2, 1: 0 });
    // The first blow takes the only one there; the pair goes off when two come together.
    const beats = resolveNight(1, grid, [wisp(0, 2, 0), wisp(0, 2, 5), wisp(0, 2, 5)]).beats;
    expect(beats.map((b) => b.some((e) => e.type === 'burst')).indexOf(true)).toBe(5);
    // After that it takes a few blows more.
    const steady = resolveNight(1, grid, Array.from({ length: 12 }, (_, i) => wisp(0, 2, Math.floor(i / 2))));
    expect(steady.bursts['02']).toBeGreaterThan(1);
    expect(steady.bursts['02']).toBeLessThanOrEqual(Math.ceil(steady.beats.length / CHARGE));
  });
  it('two of the same luck side by side strike twice as hard', () => {
    const big = [wisp(0, 2, 0, OWN * 2), wisp(0, 2, 0, OWN * 2), wisp(0, 2, 0, OWN * 2)];
    const hit = resolveNight(1, house({ 0: 2, 3: 2 }), big).beats.flat().find((e) => e.type === 'hit')!;
    expect(hit).toMatchObject({ dmg: OWN * 2, gone: true });
  });
});

describe('a run', () => {
  it('is the same for the same seed and moves', () => {
    expect(play(careful, 5)).toEqual(play(careful, 5));
    expect(nightDef(5, 3)).toEqual(nightDef(5, 3));
    expect(nightDef(5, 3)).not.toEqual(nightDef(6, 3));
    const run = play(careful, 5);
    expect(JSON.parse(JSON.stringify(run))).toEqual(run);
  });
  it('the first night holds whatever is stuck wherever', () => {
    for (let seed = 1; seed <= 60; seed++)
      for (let offer = 0; offer < 3; offer++)
        for (let to = 0; to < 9; to++) {
          const next = step(step(newRun(seed), { type: 'pick', offer, to })!, { type: 'night' })!;
          expect(next.lanterns).toBe(3);
        }
  });
  it('every offer has three lucks, one of them coming that night', () => {
    for (let seed = 1; seed <= 100; seed++)
      for (let night = 1; night <= NIGHTS; night++) {
        const { offer, wisps } = nightDef(seed, night);
        expect(new Set(offer).size).toBe(3);
        expect(wisps.some((w) => offer.includes(w.kind))).toBe(true);
      }
  });
  it('lets a pick be changed and talismans be moved until the night, but not without a pick', () => {
    const run = newRun(3);
    expect(step(run, { type: 'night' })).toBeNull();
    const a = step(run, { type: 'pick', offer: 0, to: 4 })!;
    const b = step(a, { type: 'pick', offer: 1, to: 0 })!;
    expect(b.grid.filter(Boolean)).toHaveLength(1);
    expect(step(b, { type: 'move', from: 0, to: 8 })!.grid[8]).toEqual(b.grid[0]);
    expect(step(b, { type: 'move', from: 5, to: 8 })).toBeNull();
    const day2 = step(b, { type: 'night' })!;
    expect(step(day2, { type: 'pick', offer: 0, to: 0 })).toBeNull();
  });
  it('is won after seven nights and lost with the last lantern, and says why', () => {
    const runs = Array.from({ length: 60 }, (_, i) => play(i % 2 ? random : colour, i + 1));
    const won = runs.filter((r) => r.status === 'won');
    const lost = runs.filter((r) => r.status === 'lost');
    expect(won.length && lost.length).toBeTruthy();
    for (const r of won) expect(r.reports).toHaveLength(NIGHTS);
    for (const r of lost) {
      expect(r.lanterns).toBe(0);
      const why = explainLoss(r);
      const last = r.reports.at(-1)!;
      expect(last.broken).toContain(why.lane);
      expect(last.leaks[why.lane]![why.kind]).toBe(why.count);
      for (const p of why.weakest.places) expect(last.grid[p]).not.toBeNull();
    }
  });
});

describe('source', () => {
  const root = join(import.meta.dirname, '..');
  const files = (dir: string) =>
    readdirSync(join(root, dir), { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name));
  it('the core uses no clock, page or built-in randomness', () => {
    for (const f of files('src/core')) expect(readFileSync(f, 'utf8')).not.toMatch(/Math\.random|\bDate\b|\bdocument\b|\bwindow\b/);
  });
  it('has none of the words that are ruled out', () => {
    const words = new RegExp(['dem' + 'on', 'cur' + 'se', 'rit' + 'ual', 'exor' + 'cis'].join('|'), 'i');
    for (const f of [...files('src'), ...files('scripts'), join(root, 'index.html')]) expect(readFileSync(f, 'utf8')).not.toMatch(words);
  });
});
