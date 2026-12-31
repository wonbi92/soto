import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loss, tally } from '../core/explain';
import { COLS, DEEP, MATCH, copy, newGame, offer, pick, play, throwBeans, tick } from '../core/game';
import { nameOf } from '../core/names';
import { cos, sin } from '../core/rng';
import { SPECS, isPair } from '../core/specs';
import type { Aek, Effect, Event, Game, Luck, Slots } from '../core/types';
import { DAWN, FIRST, OFFERS, makeWave } from '../core/wave';
import { fit, run } from '../scripts/bots';

const aek = (id: number, hp: number, luck: Luck = 2): Aek => ({ id, luck, hp, shape: 'loose', got: {} });
/** A sky with only what `at` says: [column, row, hp]. */
function sky(at: [number, number, number][], slots: Slots = [null, null, null, null], luck: Luck = 2): Game {
  const g = newGame(1);
  g.grid = g.grid.map(() => null);
  g.coming = g.coming.map((r) => r.map(() => null));
  at.forEach(([x, y, hp], i) => { g.grid[y * COLS + x] = aek(i, hp, luck); });
  g.slots = slots;
  return g;
}
const full = (hp: number): [number, number, number][] => Array.from({ length: COLS * 4 }, (_, i) => [i % COLS, Math.floor(i / COLS), hp]);
const hits = (out: Event[]) => out.filter((e) => e.e === 'hit');
const seen = (g: Game, aim = 0) => { const out: Event[] = []; const n = play(g, aim, out); return { out, n, names: new Set(out.flatMap((e): Effect[] => (e.e === 'fx' ? [e.name] : []))) }; };

describe('beans', () => {
  it('sine is close to the real one', () => {
    for (let a = -1800; a <= 1800; a += 37) {
      expect(sin(a)).toBeCloseTo(Math.sin((a * Math.PI) / 1800), 4);
      expect(cos(a)).toBeCloseTo(Math.cos((a * Math.PI) / 1800), 4);
    }
  });
  it('bounce off a wall and come back to the house', () => {
    const g = sky([[0, 0, 1]]);
    throwBeans(g, 700);
    let turned = false;
    let right = 0;
    while (g.phase === 'fly') {
      tick(g);
      for (const b of g.flight?.beans ?? []) { right = Math.max(right, b.x); if (b.vx < 0) turned = true; expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x).toBeLessThanOrEqual(COLS); }
    }
    expect(turned).toBe(true);
    expect(right).toBeGreaterThan(COLS - 0.2);
    expect(g.throws).toBe(1);
  });
  it('bounce off a 액 and wear it by one', () => {
    const g = sky([[3, 3, 50]]);
    throwBeans(g, 0);
    const out: Event[] = [];
    while (!hits(out).length) tick(g, out);
    expect(g.grid[3 * COLS + 3]!.hp).toBe(49);
    const b = g.flight!.beans.find((x) => x.hits)!;
    expect(b.vx * (b.x - 3.5) + b.vy * (b.y - 3.5)).toBeGreaterThan(0);
  });
  it('clear a 액 that is worn through', () => {
    const g = sky([[3, 3, 2], [0, 0, 60]]);
    play(g, 0);
    expect(g.cleared).toBe(1);
    expect(tally(g)[0]!.cleared).toBe(1);
  });
  it('wear a 액 of their own luck faster', () => {
    const worn = (luck: Luck) => { const g = sky([[3, 3, 90]], [2, null, 2, null], luck); const { out } = seen(g); return (hits(out)[0] as { hp: number }).hp; };
    expect(worn(3)).toBe(1);
    expect(worn(2)).toBe(MATCH);
  });
});

describe('talismans', () => {
  const alone: [Luck, Effect][] = [[0, 'spark'], [1, 'split'], [3, 'jump'], [4, 'ring']];
  it.each(alone)('luck %i shows as %s', (luck, effect) => {
    expect(seen(sky(full(20), [luck, null, null, null])).names).toEqual(new Set([effect]));
  });
  it('공부 goes straight through a column', () => {
    const g = sky([[3, 0, 9], [3, 1, 9], [3, 2, 9], [3, 3, 9]], [2, null, 2, null], 0);
    throwBeans(g, 0);
    while (g.flight && g.flight.tick < 75) tick(g);
    expect([0, 1, 2, 3].every((y) => (g.grid[y * COLS + 3]?.hp ?? 0) < 9)).toBe(true);
  });
  it.each([['01', 'jump'], ['02', 'home'], ['03', 'chain'], ['04', 'burst'], ['12', 'cross'], ['13', 'vine'], ['14', 'bolt'], ['23', 'grow'], ['24', 'top'], ['34', 'ring']] as [string, Effect][])('pair %s does %s, which neither does alone', (key, effect) => {
    const [a, b] = [...key].map(Number) as [Luck, Luck];
    expect(seen(sky(full(20), [a, b, null, null])).names).toContain(effect);
    expect(seen(sky(full(20), [b, a, null, null])).names).toContain(effect);
    if (!['01', '34'].includes(key)) for (const k of [a, b]) expect(seen(sky(full(20), [k, null, null, null])).names).not.toContain(effect);
  });
  it('복덩이 is one big lump, 장수복 bounces and rings', () => {
    expect(SPECS['01']).toMatchObject({ count: 1, r: 0.4 });
    expect(seen(sky(full(20), [3, 4, null, null])).names).toEqual(new Set(['ring', 'jump']));
  });
  it('every pair has its own name and flight', () => {
    const pairs = Object.keys(SPECS).filter(isPair);
    expect(pairs).toHaveLength(10);
    expect(new Set(pairs.map(nameOf)).size).toBe(10);
    expect(new Set(pairs.map((k) => JSON.stringify(SPECS[k]))).size).toBe(10);
  });
  it('돈벼락 wears the whole column, 십자불 the whole row', () => {
    const g = sky([[3, 0, 60], [3, 1, 60], [3, 2, 60], [3, 3, 60]], [1, 4, 1, 4]);
    const b = sky([0, 1, 2, 3, 4, 5, 6].map((x) => [x, 3, 60]), [1, 2, 1, 2], 0);
    play(g, 0);
    play(b, 0);
    expect(g.grid.filter(Boolean).every((a) => a!.hp < 60)).toBe(true);
    expect(b.grid.filter(Boolean).every((a) => a!.hp < 60)).toBe(true);
  });
});

describe('a night', () => {
  it('starts with thin wisps, and any of the first two throws clears some', () => {
    for (let seed = 1; seed <= 40; seed++) {
      expect(makeWave(seed).first.flat().filter(Boolean).every((t) => t!.hp === 1)).toBe(true);
      for (const aim of [-600, -300, 0, 300, 600]) {
        const g = newGame(seed);
        play(g, aim);
        const one = g.cleared;
        play(g, -aim);
        expect(one).toBeGreaterThan(0);
        expect(g.phase).toBe('offer');
      }
    }
  });
  it('sinks by one row after a throw, and the next row comes', () => {
    const g = sky([[0, 1, 99]]);
    g.coming = [[null, null, null, null, null, null, { luck: 1, hp: 5, shape: 'wide' }]];
    play(g, 700);
    expect(g.grid[2 * COLS]).toMatchObject({ id: 0 });
    expect(g.grid[6]).toMatchObject({ luck: 1, hp: 5 });
  });
  it('is lost when a 액 sinks into the house, and says which column and why', () => {
    const g = sky([[6, DEEP - 1, 99]], [null, null, null, null], 3);
    play(g, -700);
    expect(g.phase).toBe('lost');
    expect(g.reached).toEqual([6]);
    expect(loss(g)).toMatchObject({ cols: [6], luck: 3 });
    expect(['missed', 'colour']).toContain(loss(g)!.reason.why);
  });
  it('is won when nothing is left to come and the sky is clear', () => {
    const g = sky([[3, 3, 1]]);
    g.coming = [];
    play(g, 0);
    expect(g.phase).toBe('won');
  });
  it('is over by dawn at the latest', () => {
    expect(DAWN).toBe(14);
    for (let seed = 1; seed <= 20; seed++) expect(run(seed, 'plain', 'random').throws).toBeLessThanOrEqual(DAWN);
  });
  it('offers three different talismans, and only takes what was offered', () => {
    const g = newGame(4);
    play(g, 0); play(g, 0);
    expect(g.throws).toBe(OFFERS[0]);
    const cards = offer(g)!;
    expect(new Set(cards).size).toBe(3);
    const missing = ([0, 1, 2, 3, 4] as Luck[]).find((k) => !cards.includes(k))!;
    expect(pick(g, missing, [missing, null, null, null])).toBe(false);
    expect(pick(g, cards[0]!, [null, null, null, null])).toBe(false);
    expect(pick(g, cards[0]!, [null, cards[0]!, null, null])).toBe(true);
    expect(g.phase).toBe('aim');
  });
  it('gives the same run for the same seed and the same throws', () => {
    const night = () => {
      const g = newGame(12);
      const all: Event[] = [];
      for (let i = 0; g.phase !== 'won' && g.phase !== 'lost'; i++) {
        if (g.phase === 'offer') { const w = fit(g, 'colour'); pick(g, w.luck, w.slots); }
        play(g, ((i * 271) % 1200) - 600, all);
      }
      return JSON.stringify([g, all]);
    };
    expect(night()).toBe(night());
  });
  it('is plain JSON at any moment, and goes on the same from a copy', () => {
    const g = newGame(9);
    g.slots = [1, 3, 0, 2];
    throwBeans(g, 120);
    for (let i = 0; i < 90; i++) tick(g);
    const c = copy(g);
    while (g.phase === 'fly') tick(g);
    while (c.phase === 'fly') tick(c);
    expect(c).toEqual(g);
  });
  it('has three rows at the start', () => expect(makeWave(1).first).toHaveLength(FIRST));
});

describe('source', () => {
  const files = (dir: string) => readdirSync(join(import.meta.dirname, '..', dir), { withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name));
  const holding = (list: string[], what: RegExp) => list.filter((f) => what.test(readFileSync(f, 'utf8')));
  it('the core uses no clock, page or built-in randomness', () => {
    expect(holding(files('core'), /Math\.(random|sin|cos)|\bDate\b|\bdocument\b|\bwindow\b|\bprocess\b/)).toEqual([]);
  });
  it('has none of the words we do not use', () => {
    const words = new RegExp([['de', 'mon'], ['cur', 'se'], ['rit', 'ual'], ['exor', 'cis']].map((w) => w.join('')).join('|'), 'i');
    expect(holding(['app', 'core', 'scripts', 'tests', '.'].flatMap(files), words)).toEqual([]);
  });
});
