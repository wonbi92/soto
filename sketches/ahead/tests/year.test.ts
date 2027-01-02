import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  active, BAG, begin, bossOf, CALL, call, callBlock, called, canVisit, choose, dice, extraWaits, facing, fight, foeOn, fought, goOn, gone, HAND, hands, inside, judge, KINDS, layOut, lacking, left, newRecord, NIGHTS, note, odds, offer, openExtra, PIECES, place, readTrip, recipes, RELIEF, scatter, seal, Search, shake, startYear, stockOf, taken, TOKENS, TASTES, tonight, visit, WEIGHTS, type Kind, type Taste, type Trip, type Verdict,
} from '../core';

const kinds = (t: Trip): Kind[] => offer(t).map((i) => TOKENS[i]!);
/** Goes on to a night, always taking the same of the three. */
function upTo(seed: number, night: number, pick = 0): Trip {
  let t = startYear(seed, 'hot');
  for (let i = 0; i < night; i++) t = goOn(choose(t, pick)!);
  return t;
}
const lose = (t: Trip, n: number): Trip => (n ? lose(fought(t, false), n - 1) : t);

describe('the pouch', () => {
  it('shows three different kinds, and only what is still in it', () => {
    for (let seed = 1; seed < 60; seed++) {
      let t = startYear(seed, 'hot');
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
    const t = startYear(3, 'hot');
    const s = shake(t)!;
    expect(offer(s)).not.toEqual(offer(t));
    expect(shake(s)).toBeNull();
    expect(shake(goOn(choose(s, 0)!))).not.toBeNull();
  });
  it('gives one extra gift a night after the second lost fight, for nothing, and not before', () => {
    const t = choose(startYear(3, 'hot'), 0)!;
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
    const t = choose(startYear(9, 'hot'), 0)!;
    const lost = fought(t, false);
    expect(lost.luck).not.toBe(t.luck);
    expect(visit(lost, 0)!.luck).toBe(lost.luck);
  });
  it('a year is plain JSON', () => {
    const t = visit(upTo(5, 4), 2)!;
    expect(JSON.parse(JSON.stringify(t))).toEqual(t);
  });
});

describe('the pieces of the chief', () => {
  const all = PIECES.map((_, i) => i);
  const calls = (t: Trip, ...pieces: number[]): Trip => pieces.reduce((x, p) => call(x, p)!, t);
  /** A fight with what is called, ended as said, as the page does it. */
  const end = (t: Trip, won: boolean): Trip => fought(begin(t), won, called(t));
  const ready = (seed: number, night: number): Trip => choose(upTo(seed, night), 0)!;

  it('come over on top of the crowd of the night, three at most, and can be sent back', () => {
    const t = ready(4, 1);
    expect(t.run.foe).toBe(NIGHTS[1]!.foe);
    const on = calls(t, 0, 3, 5);
    expect(on.run.foe.packs.slice(0, 1)).toEqual(NIGHTS[1]!.foe.packs);
    expect(on.run.foe.packs.flatMap((p) => p.piece ?? [])).toEqual([0, 3, 5]);
    expect(CALL).toBe(3);
    expect(call(on, 6)).toBeNull();
    expect(call(on, 3)!.call).toEqual([0, 5]);
    expect(calls(on, 0, 3, 5).run.foe).toEqual(NIGHTS[1]!.foe);
    expect(call(upTo(4, 1), 0)).toBeNull();
  });
  it('are off for good after a win, and cannot be called again', () => {
    const won = end(calls(ready(4, 1), 1, 4), true);
    expect(taken(won)).toEqual([1, 4]);
    const next = choose(goOn(won), 0)!;
    expect(left(next)).toEqual(all.filter((p) => p !== 1 && p !== 4));
    expect(call(next, 4)).toBeNull();
    expect(next.call).toEqual([]);
    expect(next.run.foe).toEqual(NIGHTS[2]!.foe);
  });
  it('are back on the chief after a loss; that night nothing more can be called, and its own crowd is still there', () => {
    const t = calls(ready(4, 2), 2);
    const lost = end(t, false);
    expect(taken(lost)).toEqual([]);
    expect(callBlock(lost)).toBe('lost');
    expect(call(lost, 3)).toBeNull();
    expect(lost.run.foe).toEqual(NIGHTS[2]!.foe);
    expect(lost.run.things).toEqual(t.run.things);
    // A lost call is not one of the two lost fights that bring an extra gift.
    expect(extraWaits(lose(lost, RELIEF - 1))).toBe(false);
    expect(extraWaits(lose(lost, RELIEF))).toBe(true);
    expect(callBlock(choose(goOn(fought(lost, true)), 0)!)).toBeNull();
  });
  it('a call left in the middle of the fight is a lost one', () => {
    const t = begin(calls(ready(4, 2), 2, 5));
    const again = facing(JSON.parse(JSON.stringify(t)) as Trip);
    expect(callBlock(again)).toBe('lost');
    expect(again.call).toEqual([]);
    expect(again.run.foe).toEqual(NIGHTS[2]!.foe);
  });
  it('do not come over on a night with an extra gift', () => {
    const t = calls(lose(ready(4, 2), RELIEF), 2);
    const got = choose(openExtra(t)!, 0)!;
    expect(callBlock(got)).toBe('extra');
    expect(got.run.foe).toEqual(NIGHTS[2]!.foe);
  });
  it('going back puts those of that night and later on the chief again; the way forward keeps them', () => {
    let t = goOn(end(calls(ready(4, 0), 6), true));
    t = goOn(end(calls(choose(t, 0)!, 1, 4), true));
    t = goOn(end(calls(choose(t, 0)!, 0), true));
    expect(taken(t)).toEqual([6, 1, 4, 0]);
    const back = visit(t, 1)!;
    expect(taken(back)).toEqual([6]);
    expect(taken(visit(back, 3)!)).toEqual([6, 1, 4, 0]);
    // They have to be beaten anew, and can be.
    const anew = choose(back, 0)!;
    expect(callBlock(anew)).toBeNull();
    expect(taken(goOn(end(calls(anew, 1), true)))).toEqual([6, 1]);
  });
  it('a lost call cannot be dodged by going back, forward or closing the page', () => {
    const lost = end(calls(ready(4, 2), 2), false);
    const again = choose(visit(lost, 2)!, 1)!;
    expect(callBlock(again)).toBe('lost');
    const round = choose(goOn(choose(visit(lost, 1)!, 0)!), 0)!;
    expect([round.night, callBlock(round)]).toEqual([2, 'lost']);
    expect(callBlock(JSON.parse(JSON.stringify(lost)) as Trip)).toBe('lost');
    expect(callBlock(visit(visit(goOn(fought(lost, true)), 1)!, 3)!)).not.toBe('lost');
    expect(visit(visit(goOn(fought(lost, true)), 1)!, 3)!.spent).toEqual([2]);
  });
  it('one cannot take the safe pieces first and then go back to try for more without risk: what was won that night is lost with the call', () => {
    const safe = goOn(end(calls(ready(4, 1), 5), true));
    expect(taken(safe)).toEqual([5]);
    const greedy = end(calls(choose(visit(safe, 1)!, 0)!, 5, 0, 1), false);
    expect(taken(greedy)).toEqual([]);
    expect(taken(visit(greedy, 2)!)).toEqual([]);
    expect(left(visit(greedy, 2)!)).toEqual(all);
  });
  it('the chief of the last night is made of what is left', () => {
    const whole = NIGHTS.at(-1)!.foe;
    expect(whole).toEqual(bossOf('hot', all));
    const chief = (on: number[]) => bossOf('hot', on).packs.find((p) => p.who === 'chief')!;
    expect(chief(all)).toMatchObject({ hp: WEIGHTS.hot.core + 7 * WEIGHTS.hot.chunk, icy: true, burning: true, fog: 3, shell: 4, heavy: true });
    for (const p of all) {
      const without = all.filter((x) => x !== p);
      expect(chief(all).hp - chief(without).hp).toBe(WEIGHTS.hot.chunk);
      // Besides health every piece takes one trait with it.
      const traits = (on: number[]) => { const c = chief(on); return JSON.stringify([c.icy, c.burning, c.fog, c.shell, c.heavy, c.far, bossOf('hot', on).packs[0]!.n]); };
      expect(traits(without)).not.toBe(traits(all));
    }
    const t = goOn(end(calls(ready(4, 4), 0, 3), true));
    expect(t.run.foe).toEqual(bossOf('hot', [1, 2, 4, 5, 6]));
    expect(t.run.foe).toEqual(tonight(t));
    expect(callBlock(choose(t, 0)!)).toBe('last');
  });
  it('a fan does not move what is heavy', () => {
    const run = { things: [{ id: 1, tool: 'fan' as const, lv: 3, elv: 1 }], at: { 1: 4 }, nextId: 2, foe: { name: '', packs: [{ who: 'piece' as const, n: 1, hp: 50, far: 60, from: 0, gap: 0 }] } };
    const heavy = { ...run, foe: { name: '', packs: [{ ...run.foe.packs[0]!, heavy: true as const }] } };
    expect(fight(heavy, {}).time).toBeLessThan(fight(run, {}).time);
    expect(fight(heavy, {})).toMatchObject({ at: 'piece', left: { piece: 1 } });
  });
  it('the same seed gives the same year and the same fight, pieces and all', () => {
    const go = (): unknown => {
      const t = calls(ready(8, 3), 1, 2);
      return [t, fight({ ...t.run, at: { 1: 4, 2: 1 } }, { luck: t.luck, log: true }), end(t, true)];
    };
    expect(go()).toEqual(go());
  });
});

describe('the two kinds of year', () => {
  const all = PIECES.map((_, i) => i);
  /** Two nights on in a year of this kind, with the ice called over. */
  const on = (taste: Taste): Trip => {
    let t = startYear(5, taste);
    for (let i = 0; i < 2; i++) t = goOn(choose(t, 0)!);
    return call(choose(t, 0)!, 0)!;
  };
  const piece = (t: Trip): number => t.run.foe.packs.find((p) => p.piece === 0)!.hp;
  const chief = (t: Trip): number => {
    while (t.night < NIGHTS.length - 1) t = goOn(t.choosing ? choose(t, 0)! : t);
    return t.run.foe.packs.find((p) => p.who === 'chief')!.hp;
  };

  it('each has its own pieces and its own chief, and nothing else of its own', () => {
    expect([piece(on('mild')), piece(on('hot'))]).toEqual([100, 375]);
    const went = (t: Trip): Trip => ({ ...t, call: [] });
    expect([chief(went(on('mild'))), chief(went(on('hot')))]).toEqual([400 + 7 * 400, 700 + 7 * 650]);
    for (const taste of TASTES) expect(chief(fought(begin(on(taste)), true, [0]))).toBe(WEIGHTS[taste].core + 6 * WEIGHTS[taste].chunk);
    const bare = (taste: Taste) => bossOf(taste, all).packs.map(({ hp: _, ...p }) => p);
    expect(bare('mild')).toEqual(bare('hot'));
    for (let i = 0; i < 5; i++) expect(foeOn('mild', i, all)).toBe(foeOn('hot', i, all));
  });
  it('the year keeps its kind: on, back, forward, over a reload and to its end; a new one is a mild one unless said otherwise', () => {
    expect(startYear(1).taste).toBe('mild');
    for (const taste of TASTES) {
      const later = goOn(fought(begin(on(taste)), true, [0]));
      const back = visit(later, 1)!;
      const round = visit(readTrip(JSON.parse(JSON.stringify(back)) as Trip), 3)!;
      expect([later, back, back.ahead!, round].map((t) => t.taste)).toEqual([taste, taste, taste, taste]);
      expect(piece(readTrip(JSON.parse(JSON.stringify(on(taste))) as Trip))).toBe(piece(on(taste)));
      expect(chief(round)).toBe(WEIGHTS[taste].core + 6 * WEIGHTS[taste].chunk);
      expect(startYear(2, taste).seed).toBe(2);
    }
  });
  it('a year written down before there were two kinds keeps the heavy numbers', () => {
    const strip = ({ taste: _, ahead, ...t }: Trip): object => ({ ...t, ...(ahead ? { ahead: strip(ahead) } : {}) });
    const t = on('hot');
    expect(readTrip(JSON.parse(JSON.stringify(strip(t))) as Trip)).toEqual(t);
    const back = visit(goOn(t), 1)!;
    const read = readTrip(JSON.parse(JSON.stringify(strip(back))) as Trip);
    expect([read.taste, read.ahead!.taste]).toEqual(['hot', 'hot']);
    expect(readTrip({ ...t, taste: 'nonsense' as Taste }).taste).toBe('hot');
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
  it('a lost call is told from the fight without the pieces', () => {
    let found = 0;
    for (let seed = 1; seed < 60 && found < 3; seed++) {
      let t = choose(upTo(seed, 2), 0)!;
      const s = new Search(stockOf(t.run.things), t.run.foe, seed, undefined, 1.1);
      if (!s.step(600)) continue;
      t = { ...t, run: layOut(s.best, t.run.foe) };
      for (const p of [4, 0, 1]) t = call(t, p)!;
      const pieces = called(t);
      if (fight(t.run, { luck: t.luck }).won) continue;
      const after = fought(begin(t), false, pieces);
      const look = judge({ ...after, run: { ...after.run } }, t.run, t.luck, true, pieces);
      let v = look.next();
      while (!v.done) v = look.next();
      if (v.value.type !== 'call') continue;
      found++;
      expect(v.value.pieces).toBe(3);
      expect(v.value.without).toBe(odds({ ...t.run, foe: NIGHTS[2]!.foe }));
      expect(v.value.without).toBeGreaterThanOrEqual(0.5);
      expect(odds(t.run)).toBeLessThan(0.5);
    }
    expect(found).toBe(3);
  }, 60000);
  it.each(TASTES)('in a %s year, on a lost last night, a night that could have carried one more is named only if it really could, with the pieces of that year', (taste) => {
    let found = 0;
    for (let seed = 1; seed < 40 && found < 2; seed++) {
      let t = startYear(seed, taste);
      for (let i = 0; i < 5; i++) {
        t = choose(t, 0)!;
        const s = new Search(stockOf(t.run.things), t.run.foe, seed, undefined, 1.5);
        s.step(300);
        t = goOn({ ...t, run: { ...layOut(s.best, t.run.foe), nextId: 100 * (i + 2) } });
      }
      t = choose(t, 0)!;
      const v = end(t, true);
      if (v.type !== 'carried') continue;
      found++;
      const stop = t.past[v.night]!;
      expect(left(t)).toContain(v.piece);
      expect(odds({ ...stop.after, foe: foeOn(taste, v.night, left(t), [v.piece]) })).toBe(v.odds);
      expect(v.odds).toBeGreaterThanOrEqual(0.8);
    }
    expect(found).toBe(2);
  }, 60000);
  it('an evolution one gift away is named with what it wants', () => {
    const table = { things: [{ id: 1, tool: 'arrow' as const, lv: 1, elv: 1 }, { id: 2, lv: 1, el: 'fire' as const, elv: 1 }, { id: 3, lv: 1, el: 'wind' as const, elv: 1 }], at: {}, nextId: 4 };
    expect(recipes(table, 1).find((r) => r.evo === 'bonfire')).toMatchObject({ state: 'near', by: ['arrow'] });
    expect(recipes({ ...table, things: [...table.things, { id: 4, tool: 'arrow', lv: 1, elv: 1 }] }, 1)[0]!.state).toBe('ready');
    expect(recipes(table, 1).find((r) => r.evo === 'whirl')!.state).toBe('far');
  });
  it('the book and the seals keep what was done', () => {
    const run = { ...startYear(1, 'hot').run, things: [{ id: 1, tool: 'arrow' as const, lv: 1, el: 'fire' as const, elv: 1 }] };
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
  it('can be finished with some care, if pieces are taken off on the way', () => {
    let t = startYear(2, 'hot');
    for (let night = 0; night < NIGHTS.length; night++) {
      // Every gift is tried, with two pieces called over, with one and with none; what carries the most is taken.
      const best = [0, 1, 2].flatMap((p) => [2, 1, 0].map((n) => {
        let next = choose(t, p)!;
        for (const x of [6, 5, 2, 3, 0, 1, 4].filter((x) => left(next).includes(x)).slice(0, n)) next = call(next, x) ?? next;
        // A few searches from different beginnings; the last night is looked at longer.
        let run = next.run;
        let more = 0;
        for (let from = 0; from < 3 && !more; from++) {
          const s = new Search(stockOf(next.run.things), next.run.foe, night + from * 10, undefined, 1);
          while (more < 1.3 && s.step(night < 5 ? 600 : 2500)) {
            more = s.more;
            s.raise(1.15);
          }
          run = layOut(s.best, next.run.foe);
        }
        return { next, run, more, worth: more && called(next).length + more / 10 };
      })).reduce((a, b) => (b.worth > a.worth ? b : a));
      expect(best.more, NIGHTS[night]!.name).toBeGreaterThanOrEqual(1);
      expect(active(best.run).length).toBeGreaterThan(0);
      t = { ...best.next, run: { ...best.run, nextId: 500 + night * 20 } };
      t = fought(begin(t), true, called(t));
      if (night < NIGHTS.length - 1) t = goOn(t);
    }
    expect(goOn(t).done).toBe(true);
  }, 60000);
});

it('the rules know nothing of the page, the clock or chance', () => {
  const dir = resolve(import.meta.dirname, '../core');
  for (const f of readdirSync(dir)) expect(readFileSync(resolve(dir, f), 'utf8'), f).not.toMatch(/Math\.random|Date|document|window|performance|localStorage/);
});
