import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  active, BAG, canVisit, choose, dice, extraWaits, fight, fought, goOn, gone, HAND, hands, inside, judge, KINDS, layOut, lacking, newRecord, NIGHTS, note, odds, offer, openExtra, place, recipes, RELIEF, scatter, seal, Search, shake, startYear, stockOf, TOKENS, visit, type Kind, type Trip, type Verdict,
} from '../core';

const kinds = (t: Trip): Kind[] => offer(t).map((i) => TOKENS[i]!);
/** Goes on to a night, always taking the same of the three. */
function upTo(seed: number, night: number, pick = 0): Trip {
  let t = startYear(seed);
  for (let i = 0; i < night; i++) t = goOn(choose(t, pick)!);
  return t;
}
const lose = (t: Trip, n: number): Trip => (n ? lose(fought(t, false), n - 1) : t);

describe('the pouch', () => {
  it('shows three different kinds, and only what is still in it', () => {
    for (let seed = 1; seed < 60; seed++) {
      let t = startYear(seed);
      for (let night = 0; night < NIGHTS.length; night++) {
        expect(new Set(kinds(t)).size).toBe(HAND);
        for (const i of offer(t)) expect(gone(t)).not.toContain(i);
        t = choose(t, seed % 3)!;
        if (night < NIGHTS.length - 1) t = goOn(t);
      }
      const left = inside(gone(t));
      expect(KINDS.reduce((n, k) => n + left[k], 0)).toBe(TOKENS.length - NIGHTS.length);
      expect(KINDS.every((k) => left[k] >= 0 && left[k] <= BAG[k])).toBe(true);
    }
  });
  it('is settled by the seed: the same year twice, another seed another year', () => {
    expect(hands(7, 2, [1, 2])).toEqual(hands(7, 2, [1, 2]));
    expect(new Set(Array.from({ length: 30 }, (_, s) => hands(s, 0, [])[0]!.join())).size).toBeGreaterThan(20);
  });
  it('can be shaken once a night', () => {
    const t = startYear(3);
    const s = shake(t)!;
    expect(offer(s)).not.toEqual(offer(t));
    expect(shake(s)).toBeNull();
    expect(shake(goOn(choose(s, 0)!))).not.toBeNull();
  });
  it('gives one extra gift a night after the second lost fight, for nothing, and not before', () => {
    const t = choose(startYear(3), 0)!;
    expect(extraWaits(lose(t, RELIEF - 1))).toBe(false);
    const more = openExtra(lose(t, RELIEF))!;
    const got = choose(more, 1)!;
    expect(got.run.things).toHaveLength(t.run.things.length + 1);
    expect(extraWaits(got)).toBe(false);
    expect(extraWaits(lose(got, 9))).toBe(false);
    expect(gone(got)).toHaveLength(2);
  });
});

describe('going back', () => {
  it('finds the same draw, shaken or not, whatever is tried', () => {
    let t = upTo(11, 1);
    t = shake(t)!;
    const shown = offer(t);
    t = goOn(choose(t, 2)!);
    const back = visit(t, 1)!;
    expect(offer(back)).toEqual(shown);
    expect(shake(back)).toBeNull();
    expect(offer(visit(goOn(choose(back, 0)!), 1)!)).toEqual(shown);
  });
  it('the same gift brings the same table and the same draws after it; the way forward stays open', () => {
    let t = upTo(5, 2);
    t = choose(t, 1)!;
    t = { ...t, run: place(t.run, t.run.things.at(-1)!.id, 0)! };
    t = goOn(t);
    const back = visit(t, 2)!;
    const again = choose(back, 1)!;
    expect(again.run.at).toEqual(t.past[2]!.after.at);
    expect(offer(goOn(again))).toEqual(offer(t));
    expect(canVisit(back, 3)).toBe(true);
    expect(visit(back, 3)).toMatchObject({ night: 3, run: t.run, past: t.past });
    // Another gift leaves the later draw as it was, as far as its pieces are still there.
    const other = goOn(choose(back, 0)!);
    expect(offer(other).filter((i) => offer(t).includes(i)).length).toBeGreaterThanOrEqual(2);
  });
  it('never gives back a fight: its luck is new every time', () => {
    const t = choose(startYear(9), 0)!;
    const lost = fought(t, false);
    expect(lost.luck).not.toBe(t.luck);
    expect(visit(lost, 0)!.luck).toBe(lost.luck);
  });
  it('a year is plain JSON', () => {
    const t = visit(upTo(5, 4), 2)!;
    expect(JSON.parse(JSON.stringify(t))).toEqual(t);
  });
});

describe('what the player is told', () => {
  const end = (trip: Trip, used = false): Verdict => {
    const s = judge(trip, trip.run, trip.luck, used);
    for (;;) {
      const r = s.next();
      if (r.done) return r.value;
    }
  };
  it('why a night was lost is played out, not guessed', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 40; seed++) {
      const base = choose(upTo(seed, 1 + (seed % 5)), seed % 3)!;
      const d = new Search(stockOf(base.run.things), base.run.foe, seed);
      d.step(5);
      const trip = { ...base, run: layOut(d.best, base.run.foe) };
      if (fight(trip.run, { luck: trip.luck }).won) continue;
      const v = end(trip);
      seen.add(v.type);
      if (v.type === 'luck') expect(odds(trip.run)).toBeGreaterThanOrEqual(0.5);
      if (v.type === 'table') {
        const [had, used] = [stockOf(trip.run.things), stockOf(v.run.things)];
        for (const k of KINDS) expect(used[k]).toBeLessThanOrEqual(had[k]);
        expect(odds(v.run)).toBeGreaterThanOrEqual(0.8);
      }
      if (v.type === 'passed') expect(hands(trip.seed, trip.night, gone({ ...trip, past: trip.past.slice(0, -1) }))[0]!.map((i) => TOKENS[i])).toContain(v.kind);
      if (v.type === 'draw') expect(v.left).toBe(inside(gone(trip))[v.kind]);
      const r = fight(trip.run, { luck: trip.luck });
      expect(['arrow', 'salt', 'fan', 'kite']).toContain(lacking(trip.run, r, { luck: trip.luck }).tool);
    }
    expect(seen.size).toBeGreaterThan(2);
  }, 60000);
  it('an evolution one gift away is named with what it wants', () => {
    const table = { things: [{ id: 1, tool: 'arrow' as const, lv: 1, elv: 1 }, { id: 2, lv: 1, el: 'fire' as const, elv: 1 }, { id: 3, lv: 1, el: 'wind' as const, elv: 1 }], at: {}, nextId: 4 };
    expect(recipes(table, 1).find((r) => r.evo === 'bonfire')).toMatchObject({ state: 'near', by: ['arrow'] });
    expect(recipes({ ...table, things: [...table.things, { id: 4, tool: 'arrow', lv: 1, elv: 1 }] }, 1)[0]!.state).toBe('ready');
    expect(recipes(table, 1).find((r) => r.evo === 'whirl')!.state).toBe('far');
  });
  it('the book and the seals keep what was done', () => {
    const run = { ...startYear(1).run, things: [{ id: 1, tool: 'arrow' as const, lv: 1, el: 'fire' as const, elv: 1 }] };
    const r = note(newRecord(), run);
    expect(r.book).toEqual(['fire arrow']);
    expect(note(r, run)).toBe(r);
    expect(seal(seal(r, ['fire']), ['fire', 'time'])).toMatchObject({ seals: ['fire', 'time'], years: 2 });
  });
});

describe('the year', () => {
  it('a plan uses no more than there is', () => {
    const stock = { arrow: 3, salt: 2, fan: 1, bell: 1, kite: 2, fire: 1, water: 1, wind: 2, bolt: 1 };
    for (let k = 0; k < 50; k++) {
      const used = stockOf(layOut(scatter(stock, dice(k)), NIGHTS[0]!.foe).things);
      for (const kind of KINDS) expect(used[kind]).toBeLessThanOrEqual(stock[kind]);
    }
  });
  it('can be finished with some care', () => {
    let t = startYear(2);
    for (let night = 0; night < NIGHTS.length; night++) {
      // Every gift is tried; the one with the strongest table is taken.
      const best = [0, 1, 2].map((p) => {
        const next = choose(t, p)!;
        const s = new Search(stockOf(next.run.things), next.run.foe, night, undefined, 1);
        let more = 0;
        while (more < 2 && s.step(600)) {
          more = s.more;
          s.raise(1.2);
        }
        return { next, run: layOut(s.best, next.run.foe), more };
      }).reduce((a, b) => (b.more > a.more ? b : a));
      expect(best.more, NIGHTS[night]!.name).toBeGreaterThanOrEqual(1);
      expect(active(best.run).length).toBeGreaterThan(0);
      t = { ...best.next, run: { ...best.run, nextId: 500 + night * 20 } };
      if (night < NIGHTS.length - 1) t = goOn(t);
    }
    expect(goOn(t).done).toBe(true);
  }, 60000);
});

it('the rules know nothing of the page, the clock or chance', () => {
  const dir = resolve(import.meta.dirname, '../core');
  for (const f of readdirSync(dir)) expect(readFileSync(resolve(dir, f), 'utf8'), f).not.toMatch(/Math\.random|Date|document|window|performance|localStorage/);
});
